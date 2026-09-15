from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.models.assignment import AssignmentType, AssignmentStatus

class AssignmentBase(BaseModel):
    incident_id: str
    agency_id: Optional[str] = None
    responder_id: Optional[str] = None
    volunteer_id: Optional[str] = None
    assignment_type: AssignmentType = AssignmentType.PROFESSIONAL

class AssignmentCreate(AssignmentBase):
    role: Optional[str] = "First Aid & Evacuation Support"
    distance_km: Optional[float] = None
    match_score: Optional[float] = None
    notes: Optional[str] = None

class AssignmentUpdate(BaseModel):
    status: AssignmentStatus
    decline_reason: Optional[str] = None
    notes: Optional[str] = None
    actor_user_id: Optional[str] = None

class AssignmentResponse(AssignmentBase):
    id: str
    match_score: float
    distance_km: float
    estimated_arrival_minutes: float
    status: AssignmentStatus
    notes: Optional[str] = None
    decline_reason: Optional[str] = None
    assigned_at: datetime
    accepted_at: Optional[datetime] = None
    declined_at: Optional[datetime] = None
    en_route_at: Optional[datetime] = None
    arrived_at: Optional[datetime] = None
    responding_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None

    # Contextual metadata for operational UI
    incident_public_id: Optional[str] = None
    incident_title: Optional[str] = None
    incident_type: Optional[str] = None
    incident_severity: Optional[str] = None
    incident_location: Optional[str] = None
    responder_name: Optional[str] = None
    responder_phone: Optional[str] = None
    agency_name: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
