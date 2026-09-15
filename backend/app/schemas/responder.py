from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from app.models.responder import ResponderStatus, ResponderAvailability, ResponderVerification
from app.models.responder_capability import CapabilityType
from app.models.responder_location import LocationSource

class ResponderBase(BaseModel):
    name: str
    role: str = "Fire Responder"
    designation: Optional[str] = "Field Specialist"
    agency_id: str
    skills: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    operating_radius_km: float = 15.0
    latitude: float = 13.2625
    longitude: float = 76.4788

class ResponderCreate(ResponderBase):
    password: Optional[str] = "Responder@123" # Default demo password if not specified
    capabilities: List[CapabilityType] = []
    source: LocationSource = LocationSource.DEMO_SIMULATION

class ResponderUpdate(BaseModel):
    designation: Optional[str] = None
    status: Optional[ResponderStatus] = None
    availability_status: Optional[ResponderAvailability] = None
    verification_status: Optional[ResponderVerification] = None
    operating_radius_km: Optional[float] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None

class LocationUpdateRequest(BaseModel):
    latitude: float
    longitude: float
    accuracy_meters: float = 10.0
    source: LocationSource = LocationSource.DEMO_SIMULATION

class ResponderLocationResponse(BaseModel):
    id: str
    responder_id: str
    latitude: float
    longitude: float
    accuracy_meters: float
    source: LocationSource
    timestamp: datetime
    model_config = ConfigDict(from_attributes=True)

class ResponderResponse(ResponderBase):
    id: str
    user_id: Optional[str] = None
    agency_name: Optional[str] = None
    status: ResponderStatus
    availability_status: ResponderAvailability
    verification_status: ResponderVerification
    capabilities: List[CapabilityType] = []
    last_location_update: datetime
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
