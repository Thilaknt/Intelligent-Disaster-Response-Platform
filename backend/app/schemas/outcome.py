from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional

class IncidentOutcomeBase(BaseModel):
    people_rescued: int = 0
    people_evacuated: int = 0
    people_injured: int = 0
    people_transported: int = 0
    fatalities: int = 0
    resolution_summary: str

class IncidentOutcomeCreate(IncidentOutcomeBase):
    closed_by: Optional[str] = None

class IncidentOutcomeResponse(IncidentOutcomeBase):
    id: str
    incident_id: str
    closed_by: Optional[str] = None
    closed_at: datetime
    model_config = ConfigDict(from_attributes=True)
