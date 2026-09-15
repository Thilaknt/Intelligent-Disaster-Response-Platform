import logging
from datetime import datetime
from typing import Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.services.analytics_service import (
    get_overview_analytics,
    get_response_analytics,
    get_agency_analytics,
    get_resource_analytics,
    get_shelter_analytics,
    get_relief_analytics,
    get_recovery_analytics,
    get_damage_analytics,
    get_risk_analytics,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/analytics", tags=["Operational Analytics & Intelligence"])

@router.get("/overview")
def get_analytics_overview(
    start_date: Optional[str] = Query(None, description="ISO Start Date filter YYYY-MM-DD"),
    end_date: Optional[str] = Query(None, description="ISO End Date filter YYYY-MM-DD"),
    severity: Optional[str] = Query(None, description="Severity enum filter"),
    incident_type: Optional[str] = Query(None, description="Incident type enum filter"),
    db: Session = Depends(get_db)
):
    dt_start = None
    dt_end = None
    try:
        if start_date:
            dt_start = datetime.fromisoformat(start_date)
        if end_date:
            dt_end = datetime.fromisoformat(end_date)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid date format: {e}")

    return get_overview_analytics(db, start_date=dt_start, end_date=dt_end, severity=severity, incident_type=incident_type)

@router.get("/incidents")
def get_analytics_incidents(
    start_date: Optional[str] = Query(None),
    end_date: Optional[str] = Query(None),
    severity: Optional[str] = Query(None),
    incident_type: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Detailed incident counts and severity/source breakdowns."""
    dt_start = datetime.fromisoformat(start_date) if start_date else None
    dt_end = datetime.fromisoformat(end_date) if end_date else None
    return get_overview_analytics(db, start_date=dt_start, end_date=dt_end, severity=severity, incident_type=incident_type)

@router.get("/response")
def get_analytics_response(db: Session = Depends(get_db)):
    """Response performance timing milestones from report intake to resolution."""
    return get_response_analytics(db)

@router.get("/agencies")
def get_analytics_agencies(
    agency_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    """Agency assignment workload and completion rate analytics."""
    return get_agency_analytics(db, agency_id=agency_id)

@router.get("/resources")
def get_analytics_resources(db: Session = Depends(get_db)):
    """Pre-positioned resource inventory, deployment, and utilization analytics."""
    return get_resource_analytics(db)

@router.get("/shelters")
def get_analytics_shelters(db: Session = Depends(get_db)):
    """Evacuation shelter capacity, current occupancy, and available capacity."""
    return get_shelter_analytics(db)

@router.get("/relief")
def get_analytics_relief(db: Session = Depends(get_db)):
    """Disaster relief request item requested, allocated, and distributed metrics."""
    return get_relief_analytics(db)

@router.get("/recovery")
def get_analytics_recovery(db: Session = Depends(get_db)):
    """Longer-term recovery task progress and overall completion percentage."""
    return get_recovery_analytics(db)

@router.get("/damage")
def get_analytics_damage(db: Session = Depends(get_db)):
    """Human-verified impact numbers and damage level distribution."""
    return get_damage_analytics(db)

@router.get("/risk")
def get_analytics_risk(db: Session = Depends(get_db)):
    """Risk zones, preparedness readiness %, and internal vs external alert metrics."""
    return get_risk_analytics(db)
