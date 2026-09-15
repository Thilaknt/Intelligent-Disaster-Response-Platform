from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from app.models.agency import VerificationStatus
from app.models.volunteer import VolunteerAvailabilityStatus

class VolunteerSkillResponse(BaseModel):
    id: str
    skill: str
    category: str
    verification_status: VerificationStatus
    verified_at: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

class VolunteerBase(BaseModel):
    name: str = "Ananya Rao"
    volunteer_code: str = "V-014"
    phone: Optional[str] = "+91 98765-11014"
    email: Optional[str] = "ananya.rao.cert@resqmesh.org"
    operating_area: Optional[str] = "Tiptur Central & Riverside Sector"
    operating_radius_km: float = 10.0
    latitude: float = 13.2625
    longitude: float = 76.4788

class VolunteerCreate(VolunteerBase):
    skills: List[str] = []

class VolunteerUpdate(BaseModel):
    availability_status: Optional[VolunteerAvailabilityStatus] = None
    operating_radius_km: Optional[float] = None
    operating_area: Optional[str] = None

class VolunteerResponse(VolunteerBase):
    id: str
    verification_status: VerificationStatus
    availability_status: VolunteerAvailabilityStatus
    skills: List[VolunteerSkillResponse] = []
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
