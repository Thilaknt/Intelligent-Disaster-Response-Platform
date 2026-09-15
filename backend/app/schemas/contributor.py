from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional
from app.models.community_contributor import ContributorVerification, ContributionType

class ContributionBase(BaseModel):
    incident_id: str
    contribution_type: ContributionType = ContributionType.RESCUE_ASSISTANCE
    description: str
    people_assisted: Optional[int] = 0
    points_awarded: Optional[int] = 10

class ContributionCreate(ContributionBase):
    contributor_id: Optional[str] = None
    # If contributor_id is not provided, caller can provide name/phone to create or find contributor:
    contributor_name: Optional[str] = None
    contributor_phone: Optional[str] = None

class ContributionResponse(ContributionBase):
    id: str
    contributor_id: str
    verified_by: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

class ContributorBase(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None

class ContributorCreate(ContributorBase):
    pass

class ContributorResponse(ContributorBase):
    id: str
    contributor_code: str
    verification_status: ContributorVerification
    total_contributions: int
    total_incidents_helped: int
    created_at: datetime
    updated_at: datetime
    contributions: List[ContributionResponse] = []
    model_config = ConfigDict(from_attributes=True)
