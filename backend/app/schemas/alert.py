from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field
from app.models.alert import AlertType, AlertSeverity, AlertScope, AlertStatus

class AlertBase(BaseModel):
    title: str = Field(..., example="Tiptur Basin Flash Flood Warning")
    message: str = Field(..., example="Rapidly rising water levels in low-lying sectors. Move to higher ground.")
    alert_type: AlertType = Field(default=AlertType.GENERAL_EMERGENCY)
    severity: AlertSeverity = Field(default=AlertSeverity.WARNING)
    target_scope: AlertScope = Field(default=AlertScope.GLOBAL)
    risk_zone_id: Optional[str] = None
    target_latitude: Optional[float] = None
    target_longitude: Optional[float] = None
    target_radius_km: Optional[float] = None
    expires_at: Optional[datetime] = None

class AlertCreate(AlertBase):
    status: Optional[AlertStatus] = Field(default=AlertStatus.DRAFT)

class AlertUpdate(BaseModel):
    title: Optional[str] = None
    message: Optional[str] = None
    alert_type: Optional[AlertType] = None
    severity: Optional[AlertSeverity] = None
    target_scope: Optional[AlertScope] = None
    risk_zone_id: Optional[str] = None
    target_latitude: Optional[float] = None
    target_longitude: Optional[float] = None
    target_radius_km: Optional[float] = None
    status: Optional[AlertStatus] = None
    expires_at: Optional[datetime] = None

class AlertResponse(AlertBase):
    id: str
    status: AlertStatus
    created_by: Optional[str] = None
    issued_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    risk_zone_name: Optional[str] = None

    class Config:
        from_attributes = True

class AlertDraftAiRequest(BaseModel):
    hazard_type: str = Field(..., example="FLOOD")
    location: str = Field(..., example="Tiptur Town")
    raw_details: Optional[str] = Field(default=None, example="Water logging reported near station")
