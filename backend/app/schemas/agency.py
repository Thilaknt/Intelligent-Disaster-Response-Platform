from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from app.models.agency import AgencyType, VerificationStatus, OperationalStatus, AgencyStatus

class CapabilityResponse(BaseModel):
    id: str
    capability: str
    verification_status: VerificationStatus
    model_config = ConfigDict(from_attributes=True)

class AgencyBase(BaseModel):
    name: str
    agency_type: AgencyType
    registration_id: str
    description: Optional[str] = None
    operating_region: Optional[str] = "Tiptur Sector"
    contact_phone: Optional[str] = "+91 8134-220101"
    contact_email: Optional[str] = None
    latitude: float = 13.2625
    longitude: float = 76.4788
    status: AgencyStatus = AgencyStatus.ACTIVE
    is_demo: bool = True

class AgencyCreate(AgencyBase):
    capabilities: List[str] = []

class AgencyUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    contact_phone: Optional[str] = None
    contact_email: Optional[str] = None
    status: Optional[AgencyStatus] = None
    operational_status: Optional[OperationalStatus] = None
    verification_status: Optional[VerificationStatus] = None

from app.schemas.responder import ResponderResponse

class AgencyResponse(AgencyBase):
    id: str
    verification_status: VerificationStatus
    operational_status: OperationalStatus
    capabilities: List[CapabilityResponse] = []
    responder_count: int = 0
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class AgencyOperationalActivity(BaseModel):
    assigned_incidents: int = 0
    active_assignments: int = 0
    completed_assignments: int = 0

class AgencyDetailResponse(AgencyResponse):
    responders: List[ResponderResponse] = []
    operational_activity: AgencyOperationalActivity = AgencyOperationalActivity()

class NearbyAgencyQuery(BaseModel):
    latitude: float
    longitude: float
    radius_km: float = 10.0
