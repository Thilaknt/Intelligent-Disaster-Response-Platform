import logging
from datetime import datetime
from typing import Dict, Any, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.models.incident import Incident, IncidentStatus, IncidentSeverity, IncidentType
from app.models.assignment import Assignment, AssignmentStatus
from app.models.agency import Agency
from app.models.responder import Responder
from app.models.shelter import EvacuationShelter, PrePositionedResource
from app.models.relief import ReliefRequest, ReliefStatus
from app.models.recovery import RecoveryTask, RecoveryTaskStatus
from app.models.damage import DamageAssessment, AssessmentStatus
from app.models.risk_zone import RiskZone
from app.models.preparedness_plan import PreparednessPlan
from app.models.alert import Alert, AlertStatus
from app.services.cap_service import fetch_external_sachet_alerts

logger = logging.getLogger(__name__)

def get_overview_analytics(
    db: Session,
    start_date: Optional[datetime] = None,
    end_date: Optional[datetime] = None,
    severity: Optional[str] = None,
    incident_type: Optional[str] = None
) -> Dict[str, Any]:
    """Calculates high-level incident operational metrics strictly from DB state."""
    query = db.query(Incident)

    if start_date:
        query = query.filter(Incident.reported_at >= start_date)
    if end_date:
        query = query.filter(Incident.reported_at <= end_date)
    if severity:
        query = query.filter(Incident.severity == severity)
    if incident_type:
        query = query.filter(Incident.incident_type == incident_type)

    incidents = query.all()
    total_count = len(incidents)

    active_statuses = [
        IncidentStatus.REPORTED,
        IncidentStatus.STRUCTURED,
        IncidentStatus.ASSESSING,
        IncidentStatus.COORDINATING,
        IncidentStatus.AWAITING_RESPONSE,
        IncidentStatus.ASSIGNED,
        IncidentStatus.ACCEPTED,
        IncidentStatus.EN_ROUTE,
        IncidentStatus.ARRIVED,
        IncidentStatus.RESPONDING,
    ]
    resolved_statuses = [IncidentStatus.RESOLVED, IncidentStatus.CLOSED]

    active_count = sum(1 for i in incidents if i.status in active_statuses)
    resolved_count = sum(1 for i in incidents if i.status in resolved_statuses)
    cancelled_count = sum(1 for i in incidents if i.status == IncidentStatus.CANCELLED)

    by_severity: Dict[str, int] = {}
    by_source: Dict[str, int] = {}
    by_type: Dict[str, int] = {}
    by_date: Dict[str, int] = {}

    response_durations: List[float] = []
    resolution_durations: List[float] = []

    for inc in incidents:
        sev_str = inc.severity.value if hasattr(inc.severity, "value") else str(inc.severity)
        src_str = inc.source.value if hasattr(inc.source, "value") else str(inc.source)
        type_str = inc.incident_type.value if hasattr(inc.incident_type, "value") else str(inc.incident_type)

        by_severity[sev_str] = by_severity.get(sev_str, 0) + 1
        by_source[src_str] = by_source.get(src_str, 0) + 1
        by_type[type_str] = by_type.get(type_str, 0) + 1

        if inc.reported_at:
            dt_key = inc.reported_at.strftime("%Y-%m-%d")
            by_date[dt_key] = by_date.get(dt_key, 0) + 1

        # Calculate response time (from reported_at to first assignment or accepted timestamp)
        if inc.reported_at and inc.assignments:
            earliest_assign = min((a.created_at for a in inc.assignments if a.created_at), default=None)
            if earliest_assign and earliest_assign >= inc.reported_at:
                dur = (earliest_assign - inc.reported_at).total_seconds()
                if dur >= 0:
                    response_durations.append(dur)

        # Calculate resolution time (from reported_at to updated_at when resolved)
        if inc.reported_at and inc.status in resolved_statuses and inc.updated_at:
            dur = (inc.updated_at - inc.reported_at).total_seconds()
            if dur >= 0:
                resolution_durations.append(dur)

    avg_response_sec = sum(response_durations) / len(response_durations) if response_durations else 0.0
    avg_resolution_sec = sum(resolution_durations) / len(resolution_durations) if resolution_durations else 0.0

    return {
        "total_incidents": total_count,
        "active_incidents": active_count,
        "resolved_incidents": resolved_count,
        "cancelled_incidents": cancelled_count,
        "incidents_by_severity": by_severity,
        "incidents_by_source": by_source,
        "incidents_by_type": by_type,
        "incidents_by_date": dict(sorted(by_date.items())),
        "avg_response_time_seconds": round(avg_response_sec, 1),
        "avg_resolution_time_seconds": round(avg_resolution_sec, 1),
        "data_source": "LIVE OPERATIONAL DATABASE" if total_count > 0 else "NO DATA AVAILABLE"
    }

def get_response_analytics(db: Session) -> Dict[str, Any]:
    """Calculates lifecycle milestone timing analytics across all recorded assignments."""
    assignments = db.query(Assignment).all()
    
    report_to_assign: List[float] = []
    assign_to_accept: List[float] = []
    accept_to_enroute: List[float] = []
    enroute_to_arrived: List[float] = []
    arrived_to_responding: List[float] = []
    responding_to_resolved: List[float] = []

    for a in assignments:
        inc = a.incident
        if inc and inc.reported_at and a.created_at:
            d = (a.created_at - inc.reported_at).total_seconds()
            if d >= 0:
                report_to_assign.append(d)

        if a.created_at and a.accepted_at:
            d = (a.accepted_at - a.created_at).total_seconds()
            if d >= 0:
                assign_to_accept.append(d)

        if a.accepted_at and a.en_route_at:
            d = (a.en_route_at - a.accepted_at).total_seconds()
            if d >= 0:
                accept_to_enroute.append(d)

        if a.en_route_at and a.arrived_at:
            d = (a.arrived_at - a.en_route_at).total_seconds()
            if d >= 0:
                enroute_to_arrived.append(d)

        if a.arrived_at and a.responding_at:
            d = (a.responding_at - a.arrived_at).total_seconds()
            if d >= 0:
                arrived_to_responding.append(d)

        if a.responding_at and a.resolved_at:
            d = (a.resolved_at - a.responding_at).total_seconds()
            if d >= 0:
                responding_to_resolved.append(d)

    def _stats(arr: List[float]) -> Dict[str, Any]:
        if not arr:
            return {"average": 0.0, "min": 0.0, "max": 0.0, "observations": 0}
        return {
            "average": round(sum(arr) / len(arr), 1),
            "min": round(min(arr), 1),
            "max": round(max(arr), 1),
            "observations": len(arr)
        }

    return {
        "report_to_assignment": _stats(report_to_assign),
        "assignment_to_acceptance": _stats(assign_to_accept),
        "acceptance_to_en_route": _stats(accept_to_enroute),
        "en_route_to_arrived": _stats(enroute_to_arrived),
        "arrived_to_responding": _stats(arrived_to_responding),
        "responding_to_resolved": _stats(responding_to_resolved),
        "total_assignments_analyzed": len(assignments)
    }

def get_agency_analytics(db: Session, agency_id: Optional[str] = None) -> List[Dict[str, Any]]:
    """Calculates agency performance and workload analytics."""
    query = db.query(Agency)
    if agency_id:
        query = query.filter(Agency.id == agency_id)
    agencies = query.all()

    result = []
    for agency in agencies:
        # Find assignments for responders belonging to this agency
        responder_ids = [r.id for r in agency.responders] if hasattr(agency, "responders") else []
        assignments = db.query(Assignment).filter(Assignment.responder_id.in_(responder_ids)).all() if responder_ids else []

        assigned_count = len(assignments)
        completed_count = sum(1 for a in assignments if a.status in [AssignmentStatus.RESOLVED, AssignmentStatus.COMPLETED])
        active_count = sum(1 for a in assignments if a.status in [AssignmentStatus.ASSIGNED, AssignmentStatus.ACCEPTED, AssignmentStatus.EN_ROUTE, AssignmentStatus.ARRIVED, AssignmentStatus.RESPONDING])
        
        result.append({
            "agency_id": agency.id,
            "agency_name": agency.name,
            "agency_code": agency.registration_id,
            "service_type": agency.agency_type.value if hasattr(agency.agency_type, "value") else str(agency.agency_type),
            "responders_count": len(responder_ids),
            "incidents_assigned": assigned_count,
            "incidents_resolved": completed_count,
            "active_assignments": active_count,
            "completion_rate_pct": round((completed_count / assigned_count * 100.0), 1) if assigned_count > 0 else 0.0
        })

    return result

def get_resource_analytics(db: Session) -> Dict[str, Any]:
    """Calculates resource inventory, deployment, and utilization analytics."""
    resources = db.query(PrePositionedResource).all()
    
    total_qty = sum(r.quantity for r in resources)
    by_category: Dict[str, int] = {}
    by_status: Dict[str, int] = {}

    shortages: List[Dict[str, Any]] = []

    for r in resources:
        cat = r.resource_category or "GENERAL"
        st = r.status.value if hasattr(r.status, "value") else str(r.status)
        
        by_category[cat] = by_category.get(cat, 0) + r.quantity
        by_status[st] = by_status.get(st, 0) + r.quantity

        if r.quantity < 5:
            shortages.append({
                "id": r.id,
                "resource_name": r.resource_name,
                "quantity": r.quantity,
                "unit": r.unit,
                "status": st
            })

    deployed_qty = by_status.get("DEPLOYED", 0) + by_status.get("IN_TRANSIT", 0)
    available_qty = max(0, total_qty - deployed_qty)
    utilization_pct = round((deployed_qty / total_qty * 100.0), 1) if total_qty > 0 else 0.0

    return {
        "total_resources_types": len(resources),
        "total_inventory_units": total_qty,
        "available_units": available_qty,
        "deployed_units": deployed_qty,
        "utilization_percentage": utilization_pct,
        "resources_by_category": by_category,
        "resources_by_status": by_status,
        "resource_shortages": shortages
    }

def get_shelter_analytics(db: Session) -> Dict[str, Any]:
    """Calculates evacuation shelter occupancy and available capacity analytics."""
    shelters = db.query(EvacuationShelter).all()

    total_shelters = len(shelters)
    operational_count = sum(1 for s in shelters if str(s.status) == "OPERATIONAL" or (hasattr(s.status, "value") and s.status.value == "OPERATIONAL"))
    full_count = sum(1 for s in shelters if str(s.status) == "FULL" or (hasattr(s.status, "value") and s.status.value == "FULL") or s.current_occupancy >= s.capacity)

    total_capacity = sum(s.capacity for s in shelters)
    total_occupancy = sum(s.current_occupancy for s in shelters)
    available_capacity = max(0, total_capacity - total_occupancy)
    utilization_pct = round((total_occupancy / total_capacity * 100.0), 1) if total_capacity > 0 else 0.0

    by_type: Dict[str, int] = {}
    for s in shelters:
        stype = s.shelter_type or "COMMUNITY_HALL"
        by_type[stype] = by_type.get(stype, 0) + 1

    return {
        "total_shelters": total_shelters,
        "operational_shelters": operational_count,
        "full_shelters": full_count,
        "total_capacity": total_capacity,
        "current_occupancy": total_occupancy,
        "available_capacity": available_capacity,
        "utilization_percentage": utilization_pct,
        "shelters_by_type": by_type
    }

def get_relief_analytics(db: Session) -> Dict[str, Any]:
    """Calculates relief request item totals and distribution progress."""
    requests = db.query(ReliefRequest).all()

    total_requests = len(requests)
    qty_requested = sum(r.quantity_requested for r in requests)
    qty_allocated = sum(r.quantity_allocated for r in requests)
    qty_distributed = sum(r.quantity_distributed for r in requests)

    pending_count = sum(1 for r in requests if r.status in [ReliefStatus.REQUESTED, ReliefStatus.APPROVED])
    fulfilled_count = sum(1 for r in requests if r.status == ReliefStatus.FULFILLED)

    by_type: Dict[str, int] = {}
    by_priority: Dict[str, int] = {}

    for r in requests:
        rtype = r.relief_type.value if hasattr(r.relief_type, "value") else str(r.relief_type)
        prio = r.priority.value if hasattr(r.priority, "value") else str(r.priority)
        by_type[rtype] = by_type.get(rtype, 0) + 1
        by_priority[prio] = by_priority.get(prio, 0) + 1

    distrib_progress_pct = round((qty_distributed / qty_requested * 100.0), 1) if qty_requested > 0 else 0.0

    return {
        "total_requests": total_requests,
        "total_quantity_requested": qty_requested,
        "total_quantity_allocated": qty_allocated,
        "total_quantity_distributed": qty_distributed,
        "pending_requests": pending_count,
        "fulfilled_requests": fulfilled_count,
        "distribution_progress_pct": distrib_progress_pct,
        "requests_by_type": by_type,
        "requests_by_priority": by_priority
    }

def get_recovery_analytics(db: Session) -> Dict[str, Any]:
    """Calculates longer-term recovery task progress strictly from DB records."""
    tasks = db.query(RecoveryTask).all()

    total_tasks = len(tasks)
    completed_tasks = sum(1 for t in tasks if t.status == RecoveryTaskStatus.COMPLETED or (hasattr(t.status, "value") and t.status.value == "COMPLETED"))
    in_progress_tasks = sum(1 for t in tasks if t.status == RecoveryTaskStatus.IN_PROGRESS or (hasattr(t.status, "value") and t.status.value == "IN_PROGRESS"))
    blocked_tasks = sum(1 for t in tasks if t.status == RecoveryTaskStatus.BLOCKED or (hasattr(t.status, "value") and t.status.value == "BLOCKED"))
    planned_tasks = sum(1 for t in tasks if t.status == RecoveryTaskStatus.PLANNED or (hasattr(t.status, "value") and t.status.value == "PLANNED"))

    overall_recovery_pct = round((completed_tasks / total_tasks * 100.0), 1) if total_tasks > 0 else 0.0

    by_type: Dict[str, int] = {}
    for t in tasks:
        ttype = t.task_type.value if hasattr(t.task_type, "value") else str(t.task_type)
        by_type[ttype] = by_type.get(ttype, 0) + 1

    return {
        "total_tasks": total_tasks,
        "completed_tasks": completed_tasks,
        "in_progress_tasks": in_progress_tasks,
        "blocked_tasks": blocked_tasks,
        "planned_tasks": planned_tasks,
        "overall_recovery_pct": overall_recovery_pct,
        "tasks_by_type": by_type
    }

def get_damage_analytics(db: Session) -> Dict[str, Any]:
    """Aggregates human-verified and total damage assessment impact numbers."""
    assessments = db.query(DamageAssessment).all()

    total_assessments = len(assessments)
    verified_assessments = sum(1 for d in assessments if d.is_human_verified)

    people_affected = sum(d.people_affected for d in assessments)
    people_evacuated = sum(d.people_evacuated for d in assessments)
    people_injured = sum(d.people_injured for d in assessments)
    fatalities = sum(d.fatalities for d in assessments)
    buildings_damaged = sum(d.buildings_damaged for d in assessments)
    roads_damaged = sum(d.roads_damaged for d in assessments)
    infrastructure_damaged = sum(d.infrastructure_damaged for d in assessments)

    by_level: Dict[str, int] = {}
    for d in assessments:
        lvl = d.estimated_damage_level.value if hasattr(d.estimated_damage_level, "value") else str(d.estimated_damage_level)
        by_level[lvl] = by_level.get(lvl, 0) + 1

    return {
        "total_assessments": total_assessments,
        "human_verified_assessments": verified_assessments,
        "people_affected": people_affected,
        "people_evacuated": people_evacuated,
        "people_injured": people_injured,
        "fatalities": fatalities,
        "buildings_damaged": buildings_damaged,
        "roads_damaged": roads_damaged,
        "infrastructure_damaged": infrastructure_damaged,
        "assessments_by_level": by_level,
        "data_notice": "DEMO / SIMULATED DISASTER IMPACT DATA" if total_assessments > 0 else "NO DATA RECORDED"
    }

def get_risk_analytics(db: Session) -> Dict[str, Any]:
    """Calculates risk zones, preparedness plan readiness, and alert counts."""
    risk_zones = db.query(RiskZone).all()
    plans = db.query(PreparednessPlan).all()
    resq_alerts = db.query(Alert).all()
    try:
        sachet_alerts = fetch_external_sachet_alerts()
    except Exception:
        sachet_alerts = []

    active_zones = sum(1 for r in risk_zones if r.active)
    by_hazard: Dict[str, int] = {}
    by_severity: Dict[str, int] = {}

    for r in risk_zones:
        htype = r.risk_type.value if hasattr(r.risk_type, "value") else str(r.risk_type)
        sev = r.severity.value if hasattr(r.severity, "value") else str(r.severity)
        by_hazard[htype] = by_hazard.get(htype, 0) + 1
        by_severity[sev] = by_severity.get(sev, 0) + 1

    total_plans = len(plans)
    completed_plans = sum(1 for p in plans if p.status == "COMPLETED" or (hasattr(p.status, "value") and p.status.value == "COMPLETED"))
    overall_readiness_pct = round((completed_plans / total_plans * 100.0), 1) if total_plans > 0 else 0.0

    active_resq_alerts = sum(1 for a in resq_alerts if a.status == AlertStatus.ACTIVE or (hasattr(a.status, "value") and a.status.value == "ACTIVE"))
    active_sachet_alerts = len(sachet_alerts)

    return {
        "active_risk_zones": active_zones,
        "total_risk_zones": len(risk_zones),
        "risk_zones_by_hazard": by_hazard,
        "risk_zones_by_severity": by_severity,
        "total_preparedness_plans": total_plans,
        "completed_plans": completed_plans,
        "overall_readiness_pct": overall_readiness_pct,
        "active_resq_internal_alerts": active_resq_alerts,
        "active_external_sachet_alerts": active_sachet_alerts
    }
