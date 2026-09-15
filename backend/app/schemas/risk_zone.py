from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.risk_zone import RiskType, RiskSeverity

class RiskZoneBase(BaseModel):
    name: str = Field(..., example="Tiptur River Basin Flood Zone")
    risk_type: RiskType = Field(default=RiskType.MULTI_HAZARD)
    severity: RiskSeverity = Field(default=RiskSeverity.MODERATE)
    latitude: float = Field(..., example=13.2650)
    longitude: float = Field(..., example=76.4760)
    radius_km: float = Field(default=2.5, example=2.5)
    geometry_geojson: Optional[str] = None
    description: Optional[str] = None
    active: bool = True
    source: str = Field(default="DEMO / SIMULATED RISK ZONE")

class RiskZoneCreate(RiskZoneBase):
    pass

class RiskZoneUpdate(BaseModel):
    name: Optional[str] = None
    risk_type: Optional[RiskType] = None
    severity: Optional[RiskSeverity] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    radius_km: Optional[float] = None
    geometry_geojson: Optional[str] = None
    description: Optional[str] = None
    active: Optional[bool] = None
    source: Optional[str] = None

class RiskZoneResponse(RiskZoneBase):
    id: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
