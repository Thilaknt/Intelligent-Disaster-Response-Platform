import enum
from typing import List, Optional
from pydantic import BaseModel, Field, field_validator

class IncidentTypeEnum(str, enum.Enum):
    FIRE = "FIRE"
    FLOOD = "FLOOD"
    EARTHQUAKE = "EARTHQUAKE"
    LANDSLIDE = "LANDSLIDE"
    ROAD_ACCIDENT = "ROAD_ACCIDENT"
    BUILDING_COLLAPSE = "BUILDING_COLLAPSE"
    CYCLONE = "CYCLONE"
    STORM = "STORM"
    MEDICAL = "MEDICAL"
    MISSING_PERSON = "MISSING_PERSON"
    OTHER = "OTHER"
    UNKNOWN = "UNKNOWN"

class SeverityEnum(str, enum.Enum):
    P1_CRITICAL = "P1_CRITICAL"
    P2_HIGH = "P2_HIGH"
    P3_MODERATE = "P3_MODERATE"
    P4_LOW = "P4_LOW"
    UNKNOWN = "UNKNOWN"

class EvidenceItem(BaseModel):
    source: str = Field(default="USER_REPORTED", description="Evidence source: USER_REPORTED, VISUAL_OBSERVATION, or MODEL_INFERENCE")
    observation: str = Field(description="Direct fact or observation extracted from source")

class IncidentAnalysis(BaseModel):
    incident_type: IncidentTypeEnum = Field(default=IncidentTypeEnum.UNKNOWN, description="Classified incident type")
    severity: SeverityEnum = Field(default=SeverityEnum.UNKNOWN, description="Assessed severity priority level")
    severity_confidence: float = Field(default=0.5, ge=0.0, le=1.0, description="Confidence score normalized between 0.0 and 1.0")
    summary: str = Field(description="Concise operational summary of incident")
    people_affected: Optional[int] = Field(default=None, description="Reported or observed number of affected persons, or null if unknown")
    hazards: List[str] = Field(default_factory=list, description="Controlled hazard tags (e.g. FIRE, SMOKE, FLOOD_WATER, STRUCTURAL_DAMAGE)")
    required_resources: List[str] = Field(default_factory=list, description="Controlled response resources needed (e.g. FIRE_ENGINE, AMBULANCE, RESCUE_TEAM)")
    evidence: List[EvidenceItem] = Field(default_factory=list, description="Extracted factual evidence list distinguishing sources")
    uncertainties: List[str] = Field(default_factory=list, description="Unconfirmed or ambiguous aspects requiring responder verification")
    recommended_actions: List[str] = Field(default_factory=list, description="AI-assisted advisory recommendations for response command")
    assessment_reason: Optional[str] = Field(default=None, description="Concise operational evidence-based rationale for dispatchers")

    @field_validator("severity_confidence", mode="before")
    @classmethod
    def normalize_confidence(cls, v):
        if isinstance(v, (int, float)):
            if v > 1.0:
                v = v / 100.0
            return max(0.0, min(1.0, float(v)))
        if isinstance(v, str):
            try:
                cleaned = v.replace("%", "").strip()
                val = float(cleaned)
                if val > 1.0:
                    val = val / 100.0
                return max(0.0, min(1.0, val))
            except ValueError:
                return 0.5
        return 0.5

class TextAnalysisRequest(BaseModel):
    text: str = Field(min_length=1, description="Citizen emergency report text")

class AIAnalysisStatusResponse(BaseModel):
    incident_id: str
    public_incident_id: str
    ai_status: str
    analysis: Optional[IncidentAnalysis] = None
