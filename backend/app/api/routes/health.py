from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.services.health_service import check_system_health

router = APIRouter(tags=["System Health & Resilience"])

@router.get("/health")
def get_health(db: Session = Depends(get_db)):
    return check_system_health(db)

@router.get("/monitoring/health")
def get_monitoring_health(db: Session = Depends(get_db)):
    return check_system_health(db)
