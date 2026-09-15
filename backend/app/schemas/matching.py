from typing import List, Optional
from pydantic import BaseModel, Field

class ScoreBreakdown(BaseModel):
    capability: int = Field(..., ge=0, le=30, description="Capability match score (max 30)")
    equipment: int = Field(..., ge=0, le=20, description="Equipment availability score (max 20)")
    availability: int = Field(..., ge=0, le=15, description="Resource operational availability score (max 15)")
    eta: int = Field(..., ge=0, le=15, description="Google Routes ETA score (max 15)")
    workload: int = Field(..., ge=0, le=10, description="Current workload/capacity score (max 10)")
    distance: int = Field(..., ge=0, le=10, description="Geographic proximity score (max 10)")
    total: int = Field(..., ge=0, le=100, description="Total normalized match score out of 100")

class RecommendationItem(BaseModel):
    rank: int = Field(..., ge=1, description="Rank ordered by match score")
    candidate_id: str = Field(..., description="Unique ID of recommended candidate entity")
    candidate_name: str = Field(..., description="Display name of candidate")
    candidate_type: str = Field(..., description="Candidate entity type: AGENCY, RESPONDER, VEHICLE, or VOLUNTEER")
    
    agency_id: Optional[str] = Field(default=None, description="Parent agency ID if applicable")
    agency_name: Optional[str] = Field(default=None, description="Parent agency name if applicable")
    responder_id: Optional[str] = Field(default=None, description="Responder ID if applicable")
    resource_id: Optional[str] = Field(default=None, description="Specific vehicle or equipment resource ID if applicable")

    distance_meters: float = Field(..., description="Geodesic or route distance in meters")
    duration_seconds: Optional[float] = Field(default=None, description="Google Routes ETA in seconds (null if route unavailable)")
    distance_text: str = Field(..., description="Human-readable distance (e.g. '2.4 km')")
    duration_text: str = Field(..., description="Human-readable ETA (e.g. '6 min' or 'ETA Unavailable')")

    match_score: int = Field(..., ge=0, le=100, description="Total match score normalized to 100")
    score_breakdown: ScoreBreakdown = Field(..., description="Detailed point breakdown by scoring criteria")

    matched_capabilities: List[str] = Field(default_factory=list, description="List of incident capabilities satisfied by candidate")
    missing_capabilities: List[str] = Field(default_factory=list, description="Required capabilities missing from candidate")

    matched_equipment: List[str] = Field(default_factory=list, description="List of required equipment currently in stock")
    missing_equipment: List[str] = Field(default_factory=list, description="Required equipment missing or out of stock")

    availability: str = Field(..., description="Operational status: AVAILABLE, LIMITED, etc.")
    workload: str = Field(..., description="Current active workload descriptor (e.g. 'Low (0 active assignments)')")

    recommendation_reason: str = Field(..., description="Deterministic, explainable factual recommendation rationale")
    route_available: bool = Field(..., description="True if real Google Routes ETA was used; False if fallback was applied")

class MatchingRequest(BaseModel):
    incident_id: str = Field(..., description="ID or public_incident_id of target emergency incident")
    required_capabilities: Optional[List[str]] = Field(default=None, description="Optional override of required capabilities")
    required_equipment: Optional[List[str]] = Field(default=None, description="Optional override of required equipment")
    max_results: Optional[int] = Field(default=10, ge=1, le=50, description="Maximum number of recommendations to return")

class MatchingResponse(BaseModel):
    incident_id: str = Field(..., description="Incident ID for which matching was performed")
    status: str = Field(..., description="'RECOMMENDATIONS_AVAILABLE' or 'NO_ELIGIBLE_RESOURCE'")
    total_candidates_evaluated: int = Field(..., description="Total candidates evaluated by the matching engine")
    reason: Optional[str] = Field(default=None, description="Operational explanation if no eligible resources found")
    recommendations: List[RecommendationItem] = Field(default_factory=list, description="Ranked recommendations list")
