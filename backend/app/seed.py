import logging
from datetime import datetime
from app.core.database import SessionLocal, engine, Base
from app.core.config import settings
from app.core.security import hash_password
from app.core.spatial import coords_to_point
from app.models.user import User, UserRole
from app.models.agency import Agency, AgencyCapability, AgencyType, VerificationStatus, OperationalStatus, AgencyStatus
from app.models.responder import Responder, ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.responder_capability import ResponderCapability, CapabilityType
from app.models.responder_location import ResponderLocation, LocationSource
from app.models.volunteer import Volunteer, VolunteerSkill, VolunteerAvailabilityStatus
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.equipment import Equipment, EquipmentStatus
from app.models.incident import Incident, IncidentMedia, AIAnalysis, IncidentType, IncidentSeverity, IncidentStatus, IncidentSource
from app.models.assignment import Assignment, AssignmentType, AssignmentStatus
from app.models.notification import Notification
from app.models.community_contributor import CommunityContributor, Contribution, ContributorVerification, ContributionType
from app.models.audit_log import AuditLog
from app.models.risk_zone import RiskZone, RiskType, RiskSeverity
from app.models.preparedness_plan import PreparednessPlan, PreparednessChecklistItem, PlanPriority, PlanStatus, ChecklistItemStatus
from app.models.alert import Alert, AlertType, AlertSeverity, AlertScope, AlertStatus
from app.models.shelter import EvacuationShelter, PrePositionedResource, ShelterStatus, PrePositionedResourceStatus
from app.models.damage import DamageAssessment, DamageLevel, AssessmentStatus
from app.models.relief import ReliefRequest, ReliefType, ReliefPriority, ReliefStatus
from app.models.recovery import RecoveryTask, RecoveryTaskType, RecoveryTaskStatus, RecoveryPriority

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

def seed_database(session=None, clean_incidents=True):
    if not session:
        logger.info("Initializing database schema...")
        Base.metadata.create_all(bind=engine)
        db = SessionLocal()
        should_close = True
    else:
        db = session
        should_close = False

    try:
        logger.info("Verifying/seeding core ResQ AI Admin & SIH Demonstration Services...")

        # 0. Step 6A/6B/Phase 3 Cleanup: Purge any old test/demo incidents and obsolete responders
        if clean_incidents:
            logger.info("Purging accumulated test incidents, notifications, assignments, and phase 3 data...")
            db.query(Contribution).delete()
            db.query(CommunityContributor).delete()
            db.query(Notification).delete()
            db.query(Assignment).delete()
            db.query(AIAnalysis).delete()
            db.query(IncidentMedia).delete()
            db.query(Incident).delete()
            db.query(Alert).delete()
            db.query(PreparednessChecklistItem).delete()
            db.query(PreparednessPlan).delete()
            db.query(RiskZone).delete()
            db.query(RecoveryTask).delete()
            db.query(ReliefRequest).delete()
            db.query(DamageAssessment).delete()
            db.query(PrePositionedResource).delete()
            db.query(EvacuationShelter).delete()
            
            # Prune any responders not in the 2 demo responders
            valid_resp_emails = ["responder1a.fire@resq.ai", "responder2a.med@resq.ai"]
            all_responders = db.query(Responder).all()
            for r in all_responders:
                u = db.query(User).filter(User.id == r.user_id).first() if r.user_id else None
                if not u or u.email not in valid_resp_emails:
                    db.query(ResponderCapability).filter(ResponderCapability.responder_id == r.id).delete()
                    db.query(ResponderLocation).filter(ResponderLocation.responder_id == r.id).delete()
                    db.delete(r)
                    if u and u.email not in valid_resp_emails:
                        db.delete(u)
            # Prune obsolete non-standard admin users
            db.query(User).filter(User.role == UserRole.ADMIN, User.email != "admin@resq.ai").delete()
            db.commit()

        # 1. Ensure System Administrator exists with required demo contact phone
        admin_pwd = hash_password("Admin@ResQ2026")
        admin_user = db.query(User).filter(User.email == "admin@resq.ai").first()
        if not admin_user:
            admin_user = User(
                name="System Administrator",
                role=UserRole.ADMIN,
                email="admin@resq.ai",
                phone=settings.ADMIN_CONTACT_PHONE,
                password_hash=admin_pwd,
                is_active=True
            )
            db.add(admin_user)
            db.commit()
            db.refresh(admin_user)
        else:
            admin_user.phone = settings.ADMIN_CONTACT_PHONE
            db.commit()

        # 2. Cleanup any old demonstration agencies that are not part of the exact five SIH demo services
        valid_reg_ids = [
            "AGY-DEMO-01",
            "AGY-DEMO-02",
            "AGY-DEMO-03",
            "AGY-DEMO-04",
            "AGY-DEMO-05",
        ]
        
        old_agencies = db.query(Agency).filter(~Agency.registration_id.in_(valid_reg_ids)).all()
        for old_ag in old_agencies:
            logger.info(f"Removing obsolete demo agency: {old_ag.registration_id} ({old_ag.name})")
            # Clear associated capabilities
            db.query(AgencyCapability).filter(AgencyCapability.agency_id == old_ag.id).delete()
            # Clear associated responders
            old_responders = db.query(Responder).filter(Responder.agency_id == old_ag.id).all()
            for r in old_responders:
                db.query(ResponderCapability).filter(ResponderCapability.responder_id == r.id).delete()
                db.query(ResponderLocation).filter(ResponderLocation.responder_id == r.id).delete()
                db.delete(r)
            # Clear users associated with this agency
            db.query(User).filter(User.agency_id == old_ag.id).delete()
            # Clear vehicles and equipment
            db.query(Vehicle).filter(Vehicle.agency_id == old_ag.id).delete()
            db.query(Equipment).filter(Equipment.agency_id == old_ag.id).delete()
            db.delete(old_ag)
        db.commit()

        # 3. Seed EXACTLY FIVE Synthetic SIH Demonstration Services
        demo_services_config = [
            {
                "reg_id": "AGY-DEMO-01",
                "name": "Emergency Service 1",
                "type": AgencyType.FIRE_RESCUE,
                "description": "Synthetic SIH Demonstration Service 1 — Fire & Rescue Response Command",
                "contact_phone": "9019075061",
                "contact_email": "service1@resq.ai.demo",
                "latitude": 13.3210,
                "longitude": 76.5350,
                "region": "Tiptur North Sector — Fire & Structural Zone",
                "capabilities": ["FIRE_SUPPRESSION", "SEARCH_RESCUE", "EVACUATION"],
                "operator": {
                    "name": "Service 1 Dispatch Command",
                    "email": "service1@resq.ai",
                    "phone": "9019075061",
                },
                "responders": [
                    {
                        "name": "Responder 1-A",
                        "email": "responder1a.fire@resq.ai",
                        "phone": "9019075061",
                        "role": "Fire Captain",
                        "designation": "Rapid Suppression Specialist",
                        "lat": 13.2750,
                        "lng": 76.5000,
                        "radius_km": 5.0,
                        "capabilities": [CapabilityType.FIRE_SUPPRESSION, CapabilityType.SEARCH_RESCUE, CapabilityType.EVACUATION],
                    },
                ],
            },
            {
                "reg_id": "AGY-DEMO-02",
                "name": "Emergency Service 2",
                "type": AgencyType.AMBULANCE,
                "description": "Synthetic SIH Demonstration Service 2 — Medical & Ambulance Emergency Care",
                "contact_phone": "7975419194",
                "contact_email": "service2@resq.ai.demo",
                "latitude": 13.1820,
                "longitude": 76.4150,
                "region": "Tiptur South-West Sector — Medical & Trauma Zone",
                "capabilities": ["MEDICAL_RESPONSE", "FIRST_AID", "AMBULANCE_RESPONSE"],
                "operator": {
                    "name": "Service 2 Medical Dispatch",
                    "email": "service2@resq.ai",
                    "phone": "7975419194",
                },
                "responders": [
                    {
                        "name": "Responder 2-A",
                        "email": "responder2a.med@resq.ai",
                        "phone": "7975419194",
                        "role": "Lead Paramedic",
                        "designation": "Trauma & Advanced Life Support",
                        "lat": 13.2350,
                        "lng": 76.4550,
                        "radius_km": 5.0,
                        "capabilities": [CapabilityType.MEDICAL_RESPONSE, CapabilityType.FIRST_AID, CapabilityType.AMBULANCE_RESPONSE],
                    },
                ],
            },
            {
                "reg_id": "AGY-DEMO-03",
                "name": "Emergency Service 3",
                "type": AgencyType.POLICE,
                "description": "Synthetic SIH Demonstration Service 3 — Police & Security Response Force",
                "contact_phone": "+91 90003 00003 (DEMO)",
                "contact_email": "service3@resq.ai.demo",
                "latitude": 13.2650,
                "longitude": 76.4850,
                "region": "Tiptur Central Sector — Security & Law Enforcement Zone",
                "capabilities": ["SECURITY", "EVACUATION", "TRAFFIC_CONTROL"],
                "operator": {
                    "name": "Service 3 Police Operations",
                    "email": "service3@resq.ai",
                    "phone": "+91 90003 00003",
                },
                "responders": [],
            },
            {
                "reg_id": "AGY-DEMO-04",
                "name": "Emergency Service 4",
                "type": AgencyType.SEARCH_RESCUE,
                "description": "Synthetic SIH Demonstration Service 4 — Search & Rescue Operations Team",
                "contact_phone": "+91 90004 00004 (DEMO)",
                "contact_email": "service4@resq.ai.demo",
                "latitude": 13.2950,
                "longitude": 76.5100,
                "region": "Tiptur East Sector — Search & Technical Rescue Zone",
                "capabilities": ["SEARCH_RESCUE", "URBAN_SEARCH_RESCUE", "EVACUATION"],
                "operator": {
                    "name": "Service 4 USAR Command",
                    "email": "service4@resq.ai",
                    "phone": "+91 90004 00004",
                },
                "responders": [],
            },
            {
                "reg_id": "AGY-DEMO-05",
                "name": "Emergency Service 5",
                "type": AgencyType.RELIEF,
                "description": "Synthetic SIH Demonstration Service 5 — Relief & Volunteer Community Aid",
                "contact_phone": "+91 90005 00005 (DEMO)",
                "contact_email": "service5@resq.ai.demo",
                "latitude": 13.2150,
                "longitude": 76.4400,
                "region": "Tiptur South Sector — Humanitarian Relief Zone",
                "capabilities": ["RELIEF_DISTRIBUTION", "FIRST_AID", "EVACUATION"],
                "operator": {
                    "name": "Service 5 Relief Logistics",
                    "email": "service5@resq.ai",
                    "phone": "+91 90005 00005",
                },
                "responders": [],
            },
        ]

        shared_operator_pwd = hash_password("Service@123")
        shared_responder_pwd = hash_password("Responder@123")

        for cfg in demo_services_config:
            agency = db.query(Agency).filter(Agency.registration_id == cfg["reg_id"]).first()
            if not agency:
                agency = Agency(
                    name=cfg["name"],
                    agency_type=cfg["type"],
                    registration_id=cfg["reg_id"],
                    description=cfg["description"],
                    contact_phone=cfg["contact_phone"],
                    contact_email=cfg["contact_email"],
                    latitude=cfg["latitude"],
                    longitude=cfg["longitude"],
                    operating_region=cfg["region"],
                    status=AgencyStatus.ACTIVE,
                    verification_status=VerificationStatus.VERIFIED,
                    operational_status=OperationalStatus.AVAILABLE,
                    is_demo=True,
                )
                db.add(agency)
                db.commit()
                db.refresh(agency)
            else:
                agency.name = cfg["name"]
                agency.agency_type = cfg["type"]
                agency.contact_phone = cfg["contact_phone"]
                agency.latitude = cfg["latitude"]
                agency.longitude = cfg["longitude"]
                agency.operating_region = cfg["region"]
                agency.status = AgencyStatus.ACTIVE
                agency.verification_status = VerificationStatus.VERIFIED
                agency.operational_status = OperationalStatus.AVAILABLE
                db.commit()

            # Synchronize Capabilities
            existing_caps = {c.capability for c in db.query(AgencyCapability).filter(AgencyCapability.agency_id == agency.id).all()}
            for cap_name in cfg["capabilities"]:
                if cap_name not in existing_caps:
                    db.add(AgencyCapability(
                        agency_id=agency.id,
                        capability=cap_name,
                        verification_status=VerificationStatus.VERIFIED
                    ))
            db.commit()

            # Ensure Operator User exists
            op_cfg = cfg["operator"]
            op_user = db.query(User).filter(User.email == op_cfg["email"]).first()
            if not op_user:
                op_user = User(
                    name=op_cfg["name"],
                    role=UserRole.AGENCY_ADMIN,
                    agency_id=agency.id,
                    email=op_cfg["email"],
                    phone=op_cfg["phone"],
                    password_hash=shared_operator_pwd,
                    is_active=True
                )
                db.add(op_user)
                db.commit()
            else:
                op_user.agency_id = agency.id
                op_user.name = op_cfg["name"]
                db.commit()

            # Ensure Responders exist
            for resp_cfg in cfg["responders"]:
                u_resp = db.query(User).filter(User.email == resp_cfg["email"]).first()
                if not u_resp:
                    u_resp = User(
                        name=resp_cfg["name"],
                        role=UserRole.RESPONDER,
                        agency_id=agency.id,
                        email=resp_cfg["email"],
                        phone=resp_cfg["phone"],
                        password_hash=shared_responder_pwd,
                        is_active=True
                    )
                    db.add(u_resp)
                    db.commit()
                    db.refresh(u_resp)
                else:
                    u_resp.agency_id = agency.id
                    u_resp.name = resp_cfg["name"]
                    u_resp.phone = resp_cfg["phone"]
                    u_resp.is_active = True
                    db.commit()

                r_obj = db.query(Responder).filter(Responder.user_id == u_resp.id).first()
                if not r_obj:
                    r_obj = Responder(
                        agency_id=agency.id,
                        user_id=u_resp.id,
                        name=resp_cfg["name"],
                        role=resp_cfg["role"],
                        designation=resp_cfg["designation"],
                        status=ResponderStatus.AVAILABLE,
                        availability_status=ResponderAvailability.AVAILABLE,
                        verification_status=ResponderVerification.VERIFIED,
                        operating_radius_km=resp_cfg.get("radius_km", 15.0),
                        phone=resp_cfg["phone"],
                        latitude=resp_cfg["lat"],
                        longitude=resp_cfg["lng"],
                    )
                    db.add(r_obj)
                    db.commit()
                    db.refresh(r_obj)

                    # Capabilities
                    for c_type in resp_cfg["capabilities"]:
                        db.add(ResponderCapability(responder_id=r_obj.id, capability=c_type))

                    # Location
                    db.add(ResponderLocation(
                        responder_id=r_obj.id,
                        location=coords_to_point(resp_cfg["lat"], resp_cfg["lng"]),
                        latitude=resp_cfg["lat"],
                        longitude=resp_cfg["lng"],
                        accuracy_meters=8.0,
                        source=LocationSource.DEMO_SIMULATION
                    ))
                    db.commit()
                else:
                    r_obj.agency_id = agency.id
                    r_obj.name = resp_cfg["name"]
                    r_obj.phone = resp_cfg["phone"]
                    r_obj.latitude = resp_cfg["lat"]
                    r_obj.longitude = resp_cfg["lng"]
                    r_obj.operating_radius_km = resp_cfg.get("radius_km", 15.0)
                    r_obj.status = ResponderStatus.AVAILABLE
                    r_obj.availability_status = ResponderAvailability.AVAILABLE
                    r_obj.verification_status = ResponderVerification.VERIFIED
                    db.commit()

        # 4. Demonstrate Vehicles & Equipment associated with the five services
        svc1 = db.query(Agency).filter(Agency.registration_id == "AGY-DEMO-01").first()
        svc2 = db.query(Agency).filter(Agency.registration_id == "AGY-DEMO-02").first()
        
        if not db.query(Vehicle).first() and svc1 and svc2:
            vehicles = [
                Vehicle(agency_id=svc1.id, vehicle_code="ES1-V01", vehicle_name="Rapid Fire Tender #01", vehicle_type="Fire Engine", status=VehicleStatus.AVAILABLE, capacity="6 Crew + 3000L Water"),
                Vehicle(agency_id=svc1.id, vehicle_code="ES1-V02", vehicle_name="Heavy Rescue Carrier #02", vehicle_type="Rescue Vehicle", status=VehicleStatus.AVAILABLE, capacity="4 Crew + Rescue Rig"),
                Vehicle(agency_id=svc2.id, vehicle_code="ES2-V01", vehicle_name="Advanced Life Support Ambulance #01", vehicle_type="Ambulance", status=VehicleStatus.AVAILABLE, capacity="2 Paramedics + 1 Patient"),
            ]
            db.add_all(vehicles)

            equipment = [
                Equipment(agency_id=svc1.id, name="SCBA Breathing Units", category="Breathing Support", total_quantity=20, available_quantity=18, min_threshold=4, is_low_stock=False),
                Equipment(agency_id=svc1.id, name="Hydraulic Spreaders & Cutters", category="Extrication Tools", total_quantity=5, available_quantity=4, min_threshold=2, is_low_stock=False),
                Equipment(agency_id=svc2.id, name="Portable Defibrillator Units", category="Medical Equipment", total_quantity=12, available_quantity=10, min_threshold=3, is_low_stock=False),
            ]
            db.add_all(equipment)
            db.commit()

        # 5. Do NOT create fake/static incidents on seed (Step 6A requirement)
        # Active incidents must ONLY originate from real citizen reports or authorized operations.

        # 6. Create Community Contributor if not exists (clean profile, 0 fake contributions)
        if not db.query(CommunityContributor).filter(CommunityContributor.contributor_code == "RC-000001").first():
            contributor = CommunityContributor(
                contributor_code="RC-000001",
                name="Siddaraju B",
                phone="+91 94481 23456",
                email="siddaraju.tiptur@example.org",
                verification_status=ContributorVerification.VERIFIED,
                total_contributions=0,
                total_incidents_helped=0,
            )
            db.add(contributor)
            db.commit()

        # 7. Seed Phase 3 — Risk Intelligence, Preparedness Plans & Early Warnings
        if not db.query(RiskZone).first():
            logger.info("Seeding Phase 3 simulated Risk Zones, Preparedness Plans, and Early Warning Alerts...")
            
            rz1 = RiskZone(
                name="Tiptur River Basin Flood Zone",
                risk_type=RiskType.FLOOD,
                severity=RiskSeverity.HIGH,
                latitude=13.2650,
                longitude=76.4760,
                radius_km=2.0,
                description="Low-lying flood basin near Hemavathi river feeder canal. Vulnerable during heavy monsoonal discharge.",
                active=True,
                source="DEMO / SIMULATED RISK ZONE"
            )
            rz2 = RiskZone(
                name="Industrial Sector Fire Hazard Zone",
                risk_type=RiskType.FIRE,
                severity=RiskSeverity.CRITICAL,
                latitude=13.2580,
                longitude=76.4820,
                radius_km=1.5,
                description="Chemical storage and high-voltage transformer facility. Elevated risk of industrial thermal runaway.",
                active=True,
                source="DEMO / SIMULATED RISK ZONE"
            )
            rz3 = RiskZone(
                name="Northern Quarry Landslide Risk Area",
                risk_type=RiskType.LANDSLIDE,
                severity=RiskSeverity.MODERATE,
                latitude=13.2700,
                longitude=76.4700,
                radius_km=1.8,
                description="Unstable quarry rock slopes along northern highway bypass. Risk of debris slide during torrential rains.",
                active=True,
                source="DEMO / SIMULATED RISK ZONE"
            )
            db.add_all([rz1, rz2, rz3])
            db.commit()
            db.refresh(rz1)
            db.refresh(rz2)
            db.refresh(rz3)

            # Preparedness Plans
            p1 = PreparednessPlan(
                title="Monsoon Flood Risk Mitigation & Channel Audit",
                description="Pre-monsoon inspection of storm water drains, culverts, and high-capacity suction pump deployment.",
                risk_type=RiskType.FLOOD,
                risk_zone_id=rz1.id,
                target_area="Tiptur River Basin & Sector 4",
                priority=PlanPriority.HIGH,
                status=PlanStatus.ACTIVE,
                responsible_agency_id=svc1.id if svc1 else None,
                created_by=admin_user.id,
            )
            p2 = PreparednessPlan(
                title="Industrial Chemical Storage Fire Safety Preparedness",
                description="Inspection of industrial fire hydrants, foam suppressant reserves, and hazard evacuation routes.",
                risk_type=RiskType.FIRE,
                risk_zone_id=rz2.id,
                target_area="Industrial Complex Sector 2",
                priority=PlanPriority.CRITICAL,
                status=PlanStatus.ACTIVE,
                responsible_agency_id=svc1.id if svc1 else None,
                created_by=admin_user.id,
            )
            p3 = PreparednessPlan(
                title="Quarry Slope Stabilization & Highway Warning Setup",
                description="Geotechnical survey of quarry rockface and placement of early detection displacement sensors.",
                risk_type=RiskType.LANDSLIDE,
                risk_zone_id=rz3.id,
                target_area="Northern Highway Bypass",
                priority=PlanPriority.MEDIUM,
                status=PlanStatus.DRAFT,
                responsible_agency_id=svc2.id if svc2 else None,
                created_by=admin_user.id,
            )
            db.add_all([p1, p2, p3])
            db.commit()
            db.refresh(p1)
            db.refresh(p2)
            db.refresh(p3)

            # Checklist Items
            items = [
                PreparednessChecklistItem(plan_id=p1.id, task="Clear main drainage culvert blockages", assigned_agency_id=svc1.id if svc1 else None, required_equipment="Heavy Excavator + Debris Clearance Unit", required_personnel=6, status=ChecklistItemStatus.COMPLETED, completed_by=admin_user.id),
                PreparednessChecklistItem(plan_id=p1.id, task="Deploy mobile dewatering pumps at Sector 4 low point", assigned_agency_id=svc1.id if svc1 else None, required_equipment="20 HP Diesel Dewatering Pumps", required_personnel=4, status=ChecklistItemStatus.IN_PROGRESS),
                PreparednessChecklistItem(plan_id=p1.id, task="Stockpile sandbags at river embankment shelters", assigned_agency_id=svc2.id if svc2 else None, required_equipment="5000 Woven Sandbags", required_personnel=10, status=ChecklistItemStatus.PENDING),
                
                PreparednessChecklistItem(plan_id=p2.id, task="Verify industrial foam suppressant inventory", assigned_agency_id=svc1.id if svc1 else None, required_equipment="AFFF Foam Concentrate 2000L", required_personnel=3, status=ChecklistItemStatus.COMPLETED, completed_by=admin_user.id),
                PreparednessChecklistItem(plan_id=p2.id, task="Conduct joint fire & hazmat evacuation drill", assigned_agency_id=svc1.id if svc1 else None, required_equipment="Thermal Imaging & SCBA Packs", required_personnel=12, status=ChecklistItemStatus.IN_PROGRESS),

                PreparednessChecklistItem(plan_id=p3.id, task="Install landslide warning signage on bypass road", assigned_agency_id=svc2.id if svc2 else None, required_equipment="Reflective Hazard Signage", required_personnel=2, status=ChecklistItemStatus.PENDING),
            ]
            db.add_all(items)

            # Early Warning Alerts (1 Active, 1 Draft)
            from datetime import timedelta
            now_ts = datetime.utcnow()
            alt1 = Alert(
                title="Tiptur Basin Flash Flood Warning",
                message="Heavy monsoonal rainfall expected. Water levels in Tiptur River Basin low-lying sectors rising. Exercise extreme caution near canals.",
                alert_type=AlertType.FLOOD_WARNING,
                severity=AlertSeverity.WARNING,
                target_scope=AlertScope.RISK_ZONE,
                risk_zone_id=rz1.id,
                target_latitude=rz1.latitude,
                target_longitude=rz1.longitude,
                target_radius_km=rz1.radius_km,
                status=AlertStatus.ACTIVE,
                created_by=admin_user.id,
                issued_at=now_ts,
                expires_at=now_ts + timedelta(days=2),
            )
            alt2 = Alert(
                title="Pre-Monsoon Drainage Preparedness & Safety Notice",
                message="Routine pre-monsoon preparedness audit underway. Public advisory to clear private drain outlets.",
                alert_type=AlertType.PREPAREDNESS_NOTICE,
                severity=AlertSeverity.INFO,
                target_scope=AlertScope.GLOBAL,
                status=AlertStatus.DRAFT,
                created_by=admin_user.id,
            )
            db.add_all([alt1, alt2])
            db.commit()

        # 8. Seed Evacuation Shelters & Pre-Positioned Disaster Resources
        if not db.query(EvacuationShelter).first():
            logger.info("Seeding Evacuation Shelters and Pre-Positioned Disaster Resources...")
            s1 = EvacuationShelter(
                name="Tiptur Central Boys High School Shelter",
                shelter_type="HIGH_SCHOOL",
                capacity=300,
                current_occupancy=45,
                latitude=13.2650,
                longitude=76.4760,
                address="Near Station Road, Sector 4, Tiptur",
                status=ShelterStatus.OPERATIONAL,
                contact_phone="+91 94481 11223",
                facilities='["Food & Clean Water", "Medical Station", "Diesel Generator", "Sanitation"]'
            )
            s2 = EvacuationShelter(
                name="Industrial Area Disaster Relief Shelter",
                shelter_type="RELIEF_CAMP",
                capacity=200,
                current_occupancy=0,
                latitude=13.2580,
                longitude=76.4820,
                address="Industrial Sector 2, Tiptur Outer Bypass",
                status=ShelterStatus.STANDBY,
                contact_phone="+91 94481 44556",
                facilities='["Hazmat Protection", "Decontamination Shower", "Medical Beds"]'
            )
            s3 = EvacuationShelter(
                name="Hiriyur Town Community Hall Shelter",
                shelter_type="COMMUNITY_HALL",
                capacity=400,
                current_occupancy=120,
                latitude=13.9450,
                longitude=76.6180,
                address="Main Road, Hiriyur Town Center",
                status=ShelterStatus.OPERATIONAL,
                contact_phone="+91 94481 77889",
                facilities='["Large Kitchen", "Emergency Power", "Helipad Access", "WASH Station"]'
            )
            db.add_all([s1, s2, s3])
            db.commit()
            db.refresh(s1)
            db.refresh(s2)
            db.refresh(s3)

            r1 = PrePositionedResource(
                shelter_id=s1.id,
                resource_name="High-Volume Dewatering Pump Array",
                resource_category="DEWATERING_PUMP",
                quantity=3,
                unit="units",
                status=PrePositionedResourceStatus.PRE_POSITIONED,
                latitude=13.2650,
                longitude=76.4760,
                notes="20 HP Diesel Dewatering Pumps assigned to Tiptur Basin Flood Zone"
            )
            r2 = PrePositionedResource(
                shelter_id=s1.id,
                resource_name="Inflatable Search & Rescue Boats",
                resource_category="RESCUE_BOAT",
                quantity=2,
                unit="boats",
                status=PrePositionedResourceStatus.PRE_POSITIONED,
                latitude=13.2650,
                longitude=76.4760,
                notes="4-person inflatable boats with outboard motor kit"
            )
            r3 = PrePositionedResource(
                shelter_id=s2.id,
                agency_id=svc1.id if svc1 else None,
                resource_name="AFFF Foam Suppressant Storage (500L)",
                resource_category="FIRE_SUPPRESSION",
                quantity=2,
                unit="drums",
                status=PrePositionedResourceStatus.PRE_POSITIONED,
                latitude=13.2580,
                longitude=76.4820,
                notes="Aqueous Film Forming Foam for chemical/industrial fires"
            )
            r4 = PrePositionedResource(
                shelter_id=s3.id,
                resource_name="Emergency Power Generators (50 kVA)",
                resource_category="GENERATOR",
                quantity=2,
                unit="units",
                status=PrePositionedResourceStatus.PRE_POSITIONED,
                latitude=13.9450,
                longitude=76.6180,
                notes="Diesel power units for continuous shelter lighting and medical support"
            )
            db.add_all([r1, r2, r3, r4])
            db.commit()

        # 9. Seed Phase 5 — Simulated Relief Requests & Recovery Tasks
        if not db.query(ReliefRequest).first():
            logger.info("Seeding Phase 5 simulated Relief Requests and Recovery Tasks...")
            s1 = db.query(EvacuationShelter).filter(EvacuationShelter.shelter_type == "HIGH_SCHOOL").first()
            s3 = db.query(EvacuationShelter).filter(EvacuationShelter.shelter_type == "COMMUNITY_HALL").first()
            
            rel1 = ReliefRequest(
                shelter_id=s1.id if s1 else None,
                location="Tiptur Central Shelter — Sector 4",
                relief_type=ReliefType.WATER,
                item_name="Packaged Clean Drinking Water (20L Cans)",
                quantity_requested=50,
                quantity_allocated=30,
                quantity_distributed=20,
                unit="cans",
                priority=ReliefPriority.HIGH,
                status=ReliefStatus.IN_DISTRIBUTION,
                notes="DEMO / SIMULATED — High-priority drinking water distribution for sheltered families."
            )
            rel2 = ReliefRequest(
                shelter_id=s1.id if s1 else None,
                location="Tiptur Central Shelter — Sector 4",
                relief_type=ReliefType.FOOD,
                item_name="Ready-To-Eat Emergency Ration Packs",
                quantity_requested=100,
                quantity_allocated=100,
                quantity_distributed=80,
                unit="packs",
                priority=ReliefPriority.HIGH,
                status=ReliefStatus.IN_DISTRIBUTION,
                notes="DEMO / SIMULATED — Nutritional ration packs for evacuated residents."
            )
            rel3 = ReliefRequest(
                shelter_id=s3.id if s3 else None,
                location="Hiriyur Community Hall Relief Center",
                relief_type=ReliefType.MEDICAL,
                item_name="Family First-Aid & Trauma Care Kits",
                quantity_requested=20,
                quantity_allocated=15,
                quantity_distributed=10,
                unit="kits",
                priority=ReliefPriority.CRITICAL,
                status=ReliefStatus.IN_DISTRIBUTION,
                notes="DEMO / SIMULATED — Medical triage supplies allocated to Hiriyur shelter."
            )
            rel4 = ReliefRequest(
                shelter_id=s3.id if s3 else None,
                location="Hiriyur Community Hall Relief Center",
                relief_type=ReliefType.BLANKETS,
                item_name="High-Thermal Emergency Woolen Blankets",
                quantity_requested=60,
                quantity_allocated=40,
                quantity_distributed=40,
                unit="blankets",
                priority=ReliefPriority.MEDIUM,
                status=ReliefStatus.ALLOCATED,
                notes="DEMO / SIMULATED — Cold weather shelter blankets."
            )
            db.add_all([rel1, rel2, rel3, rel4])

            rec1 = RecoveryTask(
                title="Tiptur Sector 4 Storm Water Culvert Reconstruction",
                description="DEMO / SIMULATED — Reconstruct concrete culvert lining along station bypass road.",
                task_type=RecoveryTaskType.ROAD_REPAIR,
                responsible_agency_id=svc1.id if svc1 else None,
                priority=RecoveryPriority.HIGH,
                status=RecoveryTaskStatus.COMPLETED,
                progress_percent=100,
                created_by=admin_user.id,
                completed_at=datetime.utcnow()
            )
            rec2 = RecoveryTask(
                title="Industrial Sector 2 High-Voltage Powerline Restoration",
                description="DEMO / SIMULATED — Repair damaged transformer insulators and restringe 11kV lines.",
                task_type=RecoveryTaskType.POWER_RESTORATION,
                responsible_agency_id=svc1.id if svc1 else None,
                priority=RecoveryPriority.CRITICAL,
                status=RecoveryTaskStatus.IN_PROGRESS,
                progress_percent=60,
                created_by=admin_user.id,
                started_at=datetime.utcnow()
            )
            rec3 = RecoveryTask(
                title="Municipal Main Drainage Channel Debris Clearance",
                description="DEMO / SIMULATED — Clear silt accumulation and fallen trees blocking Vedavathi feeder channel.",
                task_type=RecoveryTaskType.DEBRIS_CLEARANCE,
                responsible_agency_id=svc1.id if svc1 else None,
                priority=RecoveryPriority.MEDIUM,
                status=RecoveryTaskStatus.IN_PROGRESS,
                progress_percent=40,
                created_by=admin_user.id,
                started_at=datetime.utcnow()
            )
            rec4 = RecoveryTask(
                title="Central High School Shelter Auxiliary Power & Sanitization",
                description="DEMO / SIMULATED — Overhaul backup diesel generator and disinfect evacuation quarters.",
                task_type=RecoveryTaskType.SHELTER_REPAIR,
                responsible_agency_id=svc2.id if svc2 else None,
                priority=RecoveryPriority.HIGH,
                status=RecoveryTaskStatus.COMPLETED,
                progress_percent=100,
                created_by=admin_user.id,
                completed_at=datetime.utcnow()
            )
            rec5 = RecoveryTask(
                title="Vedavathi Downstream Embankment Rock Reinforcement",
                description="DEMO / SIMULATED — Geotechnical rip-rap boulder placement along vulnerable river bends.",
                task_type=RecoveryTaskType.INFRASTRUCTURE_REPAIR,
                responsible_agency_id=svc2.id if svc2 else None,
                priority=RecoveryPriority.LOW,
                status=RecoveryTaskStatus.PLANNED,
                progress_percent=0,
                created_by=admin_user.id
            )
            db.add_all([rec1, rec2, rec3, rec4, rec5])
            db.commit()

        # 10. Record Audit Log
        audit = AuditLog(
            actor_user_id=admin_user.id,
            action="SYSTEM_INIT_SEED",
            entity_type="System",
            entity_id="SEED-005",
            details="Seeded ResQ AI Phase 5 setup: Simulated Relief Requests and Recovery Tasks."
        )
        db.add(audit)
        db.commit()

        logger.info("Database seeding completed successfully. Phase 5 disaster recovery & relief ready.")

    except Exception as e:
        logger.error(f"Error seeding database: {e}")
        db.rollback()
        raise e
    finally:
        if should_close:
            db.close()

if __name__ == "__main__":
    seed_database()
