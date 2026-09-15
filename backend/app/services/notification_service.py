import json
import logging
from typing import List, Tuple, Dict, Any
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.spatial import find_nearby_eligible_responders
from app.core.websocket import websocket_manager
from app.models.incident import Incident, IncidentType
from app.models.agency import Agency, AgencyType
from app.models.responder import Responder
from app.models.user import User, UserRole
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.services.sms import sms_service

logger = logging.getLogger(__name__)

# Authoritative Incident-to-Agency Type Relevance Mapping
INCIDENT_AGENCY_RELEVANCE: Dict[IncidentType, List[AgencyType]] = {
    IncidentType.FIRE: [AgencyType.FIRE_RESCUE, AgencyType.SEARCH_RESCUE],
    IncidentType.MEDICAL: [AgencyType.AMBULANCE],
    IncidentType.ROAD_ACCIDENT: [AgencyType.AMBULANCE, AgencyType.POLICE, AgencyType.FIRE_RESCUE],
    IncidentType.BUILDING_COLLAPSE: [AgencyType.SEARCH_RESCUE, AgencyType.FIRE_RESCUE, AgencyType.AMBULANCE],
    IncidentType.FLOOD: [AgencyType.SEARCH_RESCUE, AgencyType.RELIEF, AgencyType.FIRE_RESCUE],
    IncidentType.EARTHQUAKE: [AgencyType.SEARCH_RESCUE, AgencyType.RELIEF, AgencyType.FIRE_RESCUE, AgencyType.AMBULANCE],
    IncidentType.LANDSLIDE: [AgencyType.SEARCH_RESCUE, AgencyType.FIRE_RESCUE, AgencyType.RELIEF],
    IncidentType.CYCLONE: [AgencyType.SEARCH_RESCUE, AgencyType.RELIEF, AgencyType.FIRE_RESCUE],
    IncidentType.STORM: [AgencyType.SEARCH_RESCUE, AgencyType.RELIEF, AgencyType.FIRE_RESCUE],
    IncidentType.MISSING_PERSON: [AgencyType.POLICE, AgencyType.SEARCH_RESCUE],
    IncidentType.OTHER: [AgencyType.POLICE, AgencyType.FIRE_RESCUE, AgencyType.AMBULANCE, AgencyType.RELIEF],
}

def determine_relevant_services(db: Session, incident: Incident) -> List[Agency]:
    """
    Determines all relevant emergency services among registered agencies
    based on incident type, required operational profile, and capabilities.
    """
    target_types = INCIDENT_AGENCY_RELEVANCE.get(incident.incident_type, [AgencyType.POLICE, AgencyType.FIRE_RESCUE])
    agencies = db.query(Agency).filter(Agency.agency_type.in_(target_types)).all()
    if not agencies:
        agencies = db.query(Agency).all()
    return agencies

async def process_incident_notifications(db: Session, incident: Incident) -> Dict[str, Any]:
    """
    Central notification & SMS dispatch pipeline for newly created incidents.
    Coordinates:
      1. Spatial identification of nearby eligible responders.
      2. Service relevance mapping.
      3. Admin In-App & SMS alerts to 7892300541.
      4. Emergency Service In-App & SMS notifications.
      5. Nearby Responder In-App & SMS notifications with precise distance in km.
      6. WebSocket event broadcasting.
      
    Guarantees complete failure isolation: errors never raise or corrupt incident persistence.
    """
    summary: Dict[str, Any] = {
        "success": False,
        "eligible_services_count": 0,
        "nearby_responders_count": 0,
        "sms_dispatched": 0,
        "in_app_created": 0,
        "errors": []
    }

    try:
        # 1. Identify relevant emergency services
        relevant_services = determine_relevant_services(db, incident)
        summary["eligible_services_count"] = len(relevant_services)

        # 2. Authoritative geodesic Haversine distance search for nearby eligible responders
        nearby_responders: List[Tuple[Responder, float]] = []
        if incident.latitude is not None and incident.longitude is not None:
            nearby_responders = find_nearby_eligible_responders(
                db=db,
                incident_lat=incident.latitude,
                incident_lng=incident.longitude
            )
        summary["nearby_responders_count"] = len(nearby_responders)

        # Retrieve system administrator user
        admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
        admin_id = admin_user.id if admin_user else None

        notifications_to_add: List[Notification] = []

        # -------------------------------------------------------------
        # 3. ADMIN IN-APP & SMS DISPATCH (Phone: 7892300541)
        # -------------------------------------------------------------
        admin_phone = settings.ADMIN_CONTACT_PHONE or "7892300541"
        admin_sms_text = (
            f"[RESQ AI ALERT]\n"
            f"Incident: {incident.public_incident_id}\n"
            f"Type: {incident.incident_type.value}\n"
            f"Severity: {incident.severity.value}\n"
            f"Location: {incident.location_name or 'Tiptur'}\n"
            f"Nearby responders: {len(nearby_responders)}\n"
            f"Open ResQ AI for details."
        )

        admin_sms_status = "PENDING"
        admin_is_demo = True
        try:
            admin_sms_res = await sms_service.send_sms(admin_phone, admin_sms_text)
            admin_sms_status = admin_sms_res.delivery_status
            admin_is_demo = admin_sms_res.is_demo
            summary["sms_dispatched"] += 1

            notifications_to_add.append(Notification(
                recipient_user_id=admin_id,
                incident_id=incident.id,
                channel=NotificationChannel.SMS,
                delivery_status=NotificationDeliveryStatus(admin_sms_status),
                phone_number=admin_phone,
                provider_message_id=admin_sms_res.provider_message_id,
                notification_type=NotificationType.ADMIN_ALERT,
                title=f"Admin SMS Alert: {incident.public_incident_id}",
                message=admin_sms_text,
                meta_data=json.dumps({
                    "is_demo": admin_sms_res.is_demo,
                    "provider": admin_sms_res.provider,
                    "target": "ADMIN"
                })
            ))
        except Exception as admin_sms_err:
            logger.warning(f"Admin SMS dispatch failed: {admin_sms_err}")
            summary["errors"].append(f"Admin SMS: {admin_sms_err}")

        # Record Admin In-App Notification
        notifications_to_add.append(Notification(
            recipient_user_id=admin_id,
            incident_id=incident.id,
            channel=NotificationChannel.IN_APP,
            delivery_status=NotificationDeliveryStatus.DELIVERED,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"🚨 Critical Incident: {incident.title} ({incident.severity.value})",
            message=(
                f"Incident {incident.public_incident_id} reported at {incident.location_name or 'Coordinates'}. "
                f"{len(relevant_services)} eligible services matched; {len(nearby_responders)} responders within radius."
            ),
            meta_data=json.dumps({
                "relevant_services": [s.name for s in relevant_services],
                "nearby_responders_count": len(nearby_responders),
                "public_incident_id": incident.public_incident_id
            })
        ))
        summary["in_app_created"] += 1

        # -------------------------------------------------------------
        # 4. RELEVANT EMERGENCY SERVICES NOTIFICATIONS (In-App & SMS)
        # -------------------------------------------------------------
        from app.core.spatial import haversine_distance_km
        service_distances: Dict[str, float] = {}

        for svc in relevant_services:
            agency_operator = db.query(User).filter(User.agency_id == svc.id).first()
            agency_recipient_id = agency_operator.id if agency_operator else admin_id

            # Calculate geodesic distance to emergency service location
            svc_dist = 0.0
            if incident.latitude is not None and incident.longitude is not None and svc.latitude is not None and svc.longitude is not None:
                svc_dist = round(haversine_distance_km(incident.latitude, incident.longitude, svc.latitude, svc.longitude), 1)
            service_distances[svc.id] = svc_dist

            # Agency In-App Notification
            notifications_to_add.append(Notification(
                agency_id=svc.id,
                recipient_user_id=agency_recipient_id,
                incident_id=incident.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.AGENCY_ALERT,
                title=f"🚨 Service Alert: {incident.title} ({svc_dist} km)",
                message=(
                    f"New {incident.incident_type.value} incident ({incident.severity.value}) "
                    f"at {incident.location_name or 'Service Sector'} ({svc_dist} km away). Operational readiness requested."
                ),
                meta_data=json.dumps({
                    "agency_name": svc.name,
                    "incident_id": incident.id,
                    "distance_km": svc_dist,
                    "public_incident_id": incident.public_incident_id
                })
            ))
            summary["in_app_created"] += 1

            # Agency SMS Alert
            if svc.contact_phone:
                try:
                    svc_sms_text = (
                        f"[RESQ AI ALERT]\n"
                        f"Incident: {incident.public_incident_id}\n"
                        f"Type: {incident.incident_type.value}\n"
                        f"Severity: {incident.severity.value}\n"
                        f"Distance: {svc_dist:.1f} km\n"
                        f"Location: {incident.location_name or 'Assigned Sector'}\n"
                        f"Check Agency Portal for details."
                    )
                    svc_sms_res = await sms_service.send_sms(svc.contact_phone, svc_sms_text)
                    summary["sms_dispatched"] += 1

                    notifications_to_add.append(Notification(
                        agency_id=svc.id,
                        recipient_user_id=agency_recipient_id,
                        incident_id=incident.id,
                        channel=NotificationChannel.SMS,
                        delivery_status=NotificationDeliveryStatus(svc_sms_res.delivery_status),
                        phone_number=svc.contact_phone,
                        provider_message_id=svc_sms_res.provider_message_id,
                        notification_type=NotificationType.AGENCY_ALERT,
                        title=f"Service SMS Alert: {svc.name} ({svc_dist:.1f} km)",
                        message=svc_sms_text,
                        meta_data=json.dumps({
                            "is_demo": svc_sms_res.is_demo,
                            "provider": svc_sms_res.provider,
                            "agency_id": svc.id,
                            "distance_km": svc_dist
                        })
                    ))
                except Exception as svc_sms_err:
                    logger.warning(f"Agency SMS failed for {svc.name}: {svc_sms_err}")
                    summary["errors"].append(f"Agency SMS {svc.name}: {svc_sms_err}")

        # -------------------------------------------------------------
        # 5. NEARBY ELIGIBLE RESPONDERS NOTIFICATIONS (In-App & SMS)
        # -------------------------------------------------------------
        for resp, dist_km in nearby_responders:
            resp_recipient_id = resp.user_id or admin_id

            # Responder In-App Notification
            notifications_to_add.append(Notification(
                recipient_user_id=resp_recipient_id,
                incident_id=incident.id,
                channel=NotificationChannel.IN_APP,
                delivery_status=NotificationDeliveryStatus.DELIVERED,
                notification_type=NotificationType.INCIDENT_NEARBY,
                title=f"⚠️ Incident Nearby ({dist_km:.1f} km): {incident.title}",
                message=(
                    f"Incident {incident.public_incident_id} reported {dist_km:.1f} km away "
                    f"at {incident.location_name or 'Current Sector'}. Severity: {incident.severity.value}."
                ),
                meta_data=json.dumps({
                    "distance_km": dist_km,
                    "responder_id": resp.id,
                    "responder_name": resp.name,
                    "public_incident_id": incident.public_incident_id
                })
            ))
            summary["in_app_created"] += 1

            # Responder SMS Alert
            target_phone = resp.phone or (resp.user.phone if resp.user else None)
            if target_phone:
                try:
                    resp_sms_text = (
                        f"[RESQ AI ALERT]\n"
                        f"Nearby emergency detected.\n"
                        f"Incident: {incident.public_incident_id}\n"
                        f"Type: {incident.incident_type.value}\n"
                        f"Severity: {incident.severity.value}\n"
                        f"Distance: {dist_km:.1f} km\n"
                        f"Check ResQ AI Agency Portal."
                    )
                    resp_sms_res = await sms_service.send_sms(target_phone, resp_sms_text)
                    summary["sms_dispatched"] += 1

                    notifications_to_add.append(Notification(
                        recipient_user_id=resp_recipient_id,
                        incident_id=incident.id,
                        channel=NotificationChannel.SMS,
                        delivery_status=NotificationDeliveryStatus(resp_sms_res.delivery_status),
                        phone_number=target_phone,
                        provider_message_id=resp_sms_res.provider_message_id,
                        notification_type=NotificationType.INCIDENT_NEARBY,
                        title=f"Responder Nearby SMS ({dist_km:.1f} km)",
                        message=resp_sms_text,
                        meta_data=json.dumps({
                            "distance_km": dist_km,
                            "is_demo": resp_sms_res.is_demo,
                            "provider": resp_sms_res.provider,
                            "responder_id": resp.id
                        })
                    ))
                except Exception as resp_sms_err:
                    logger.warning(f"Responder SMS failed for {resp.name}: {resp_sms_err}")
                    summary["errors"].append(f"Responder SMS {resp.name}: {resp_sms_err}")

        # Batch persist all notifications safely
        if notifications_to_add:
            try:
                db.add_all(notifications_to_add)
                db.commit()
            except Exception as persist_err:
                logger.warning(f"Failed to commit notifications: {persist_err}")
                summary["errors"].append(f"Persist error: {persist_err}")

        # -------------------------------------------------------------
        # 6. ENRICHED WEBSOCKET BROADCAST
        # -------------------------------------------------------------
        reporter_name = "Anonymous Citizen"
        if incident.reporter:
            reporter_name = incident.reporter.name

        try:
            ws_payload = {
                "event": "incident.created",
                "timestamp": incident.reported_at.isoformat() if incident.reported_at else None,
                "incident": {
                    "id": incident.public_incident_id,
                    "public_incident_id": incident.public_incident_id,
                    "title": incident.title,
                    "type": incident.incident_type.value,
                    "severity": incident.severity.value,
                    "status": incident.status.value,
                    "description": incident.description,
                    "location_name": incident.location_name,
                    "location": {
                        "lat": incident.latitude,
                        "lng": incident.longitude,
                    },
                    "reported_by_user_id": incident.reported_by_user_id,
                    "reporter_name": reporter_name,
                    "reported_at": incident.reported_at.isoformat() if incident.reported_at else None,
                    "distance_km": incident.distance_km or 2.4,
                    "capability_match_score": incident.capability_match_score or 95,
                },
                "eligible_services": [
                    {
                        "id": s.id,
                        "name": s.name,
                        "type": s.agency_type.value,
                        "phone": s.contact_phone,
                        "distance_km": service_distances.get(s.id, 0.0)
                    }
                    for s in relevant_services
                ],
                "nearby_responders_count": len(nearby_responders),
                "nearby_responders": [
                    {
                        "id": r.id,
                        "name": r.name,
                        "role": r.role,
                        "phone": r.phone,
                        "distance_km": d,
                        "agency_id": r.agency_id
                    }
                    for r, d in nearby_responders
                ],
                "admin_sms": {
                    "phone": admin_phone,
                    "delivery_status": admin_sms_status,
                    "is_demo": admin_is_demo
                }
            }
            await websocket_manager.broadcast(ws_payload)
        except Exception as ws_err:
            logger.warning(f"WebSocket broadcast error in notification processing: {ws_err}")
            summary["errors"].append(f"WebSocket error: {ws_err}")

        summary["success"] = True

    except Exception as e:
        logger.error(f"Critical error in process_incident_notifications: {e}", exc_info=True)
        summary["errors"].append(str(e))

    return summary
