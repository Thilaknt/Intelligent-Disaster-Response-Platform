from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from app.models.incident import IncidentType, IncidentSeverity, IncidentStatus, IncidentSource

class IncidentMediaResponse(BaseModel):
    id: str
    media_type: str
    object_key: str
    original_filename: str
    mime_type: str
    file_size: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class IncidentBase(BaseModel):
    title: str = "Emergency Incident"
    incident_type: IncidentType = IncidentType.FIRE
    description: str
    severity: IncidentSeverity = IncidentSeverity.P1_CRITICAL
    source: IncidentSource = IncidentSource.SOS
    location_name: str = "Tiptur Sector"
    latitude: float = 13.2625
    longitude: float = 76.4788
    location_accuracy: float = 18.0
    voice_transcript: Optional[str] = None

class IncidentCreate(IncidentBase):
    client_incident_id: Optional[str] = None
    reported_by_user_id: Optional[str] = None
    reporter_name: Optional[str] = None

class IncidentUpdate(BaseModel):
    status: Optional[IncidentStatus] = None
    severity: Optional[IncidentSeverity] = None
    description: Optional[str] = None

class IncidentResponse(IncidentBase):
    id: str
    public_incident_id: str
    client_incident_id: Optional[str] = None
    ai_analysis_status: Optional[str] = "PENDING"
    ai_analysis_data: Optional[str] = None
    status: IncidentStatus
    reported_by_user_id: Optional[str] = None
    reporter_name: str = "Anonymous Citizen"
    distance_km: float = 2.4
    capability_match_score: int = 95
    reported_at: datetime
    updated_at: datetime
    media_items: List[IncidentMediaResponse] = []
    model_config = ConfigDict(from_attributes=True)
