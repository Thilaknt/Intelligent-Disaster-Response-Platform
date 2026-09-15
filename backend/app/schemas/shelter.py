from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.shelter import ShelterStatus, PrePositionedResourceStatus

class PrePositionedResourceBase(BaseModel):
    shelter_id: Optional[str] = None
    risk_zone_id: Optional[str] = None
    agency_id: Optional[str] = None
    resource_name: str = Field(..., example="High-Volume Dewatering Pump Array")
    resource_category: str = Field(default="GENERAL", example="DEWATERING_PUMP")
    quantity: int = Field(default=1, ge=1)
    unit: str = Field(default="units", example="units")
    status: PrePositionedResourceStatus = Field(default=PrePositionedResourceStatus.PRE_POSITIONED)
    latitude: float = Field(..., example=13.2650)
    longitude: float = Field(..., example=76.4760)
    notes: Optional[str] = None

class PrePositionedResourceCreate(PrePositionedResourceBase):
    pass

class PrePositionedResourceUpdate(BaseModel):
    shelter_id: Optional[str] = None
    risk_zone_id: Optional[str] = None
    agency_id: Optional[str] = None
    resource_name: Optional[str] = None
    resource_category: Optional[str] = None
    quantity: Optional[int] = None
    unit: Optional[str] = None
    status: Optional[PrePositionedResourceStatus] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    notes: Optional[str] = None

class PrePositionedResourceResponse(PrePositionedResourceBase):
    id: str
    created_at: datetime
    updated_at: datetime
    shelter_name: Optional[str] = None

    class Config:
        from_attributes = True


class EvacuationShelterBase(BaseModel):
    name: str = Field(..., example="Tiptur Central Boys High School Shelter")
    shelter_type: str = Field(default="COMMUNITY_HALL", example="HIGH_SCHOOL")
    capacity: int = Field(default=100, ge=1)
    current_occupancy: int = Field(default=0, ge=0)
    latitude: float = Field(..., example=13.2650)
    longitude: float = Field(..., example=76.4760)
    address: Optional[str] = None
    status: ShelterStatus = Field(default=ShelterStatus.STANDBY)
    contact_phone: Optional[str] = None
    facilities: Optional[str] = None # JSON string or comma list

class EvacuationShelterCreate(EvacuationShelterBase):
    pass

class EvacuationShelterUpdate(BaseModel):
    name: Optional[str] = None
    shelter_type: Optional[str] = None
    capacity: Optional[int] = None
    current_occupancy: Optional[int] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    address: Optional[str] = None
    status: Optional[ShelterStatus] = None
    contact_phone: Optional[str] = None
    facilities: Optional[str] = None

class EvacuationShelterResponse(EvacuationShelterBase):
    id: str
    created_at: datetime
    updated_at: datetime
    resources: List[PrePositionedResourceResponse] = []

    class Config:
        from_attributes = True
