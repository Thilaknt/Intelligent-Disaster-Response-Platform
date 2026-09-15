from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field, model_validator
from app.models.damage import DamageLevel, AssessmentStatus

class DamageAssessmentBase(BaseModel):
    estimated_damage_level: DamageLevel = Field(default=DamageLevel.MODERATE)
    people_affected: int = Field(default=0, ge=0)
    people_evacuated: int = Field(default=0, ge=0)
    people_injured: int = Field(default=0, ge=0)
    fatalities: int = Field(default=0, ge=0)
    buildings_damaged: int = Field(default=0, ge=0)
    roads_damaged: int = Field(default=0, ge=0)
    vehicles_damaged: int = Field(default=0, ge=0)
    infrastructure_damaged: int = Field(default=0, ge=0)
    summary: Optional[str] = None

class DamageAssessmentCreate(DamageAssessmentBase):
    assessment_status: Optional[AssessmentStatus] = Field(default=AssessmentStatus.DRAFT)

class DamageAssessmentUpdate(BaseModel):
    assessment_status: Optional[AssessmentStatus] = None
    estimated_damage_level: Optional[DamageLevel] = None
    people_affected: Optional[int] = Field(default=None, ge=0)
    people_evacuated: Optional[int] = Field(default=None, ge=0)
    people_injured: Optional[int] = Field(default=None, ge=0)
    fatalities: Optional[int] = Field(default=None, ge=0)
    buildings_damaged: Optional[int] = Field(default=None, ge=0)
    roads_damaged: Optional[int] = Field(default=None, ge=0)
    vehicles_damaged: Optional[int] = Field(default=None, ge=0)
    infrastructure_damaged: Optional[int] = Field(default=None, ge=0)
    summary: Optional[str] = None

class DamageAssessmentResponse(DamageAssessmentBase):
    id: str
    incident_id: str
    assessed_by: Optional[str] = None
    assessment_status: AssessmentStatus
    ai_classification: Optional[str] = None
    ai_summary: Optional[str] = None
    ai_confidence: Optional[str] = None
    is_ai_assisted: bool = True
    is_human_verified: bool = False
    verified_by: Optional[str] = None
    verified_at: Optional[datetime] = None
    disclaimer: str = "AI-assisted assessment — requires human verification"
    created_at: datetime
    updated_at: datetime
    incident_title: Optional[str] = None

    class Config:
        from_attributes = True
