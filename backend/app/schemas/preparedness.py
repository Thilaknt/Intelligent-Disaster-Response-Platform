from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.risk_zone import RiskType
from app.models.preparedness_plan import PlanPriority, PlanStatus, ChecklistItemStatus

# Checklist Item Schemas
class ChecklistItemBase(BaseModel):
    task: str = Field(..., example="Audit emergency drainage channels")
    description: Optional[str] = None
    assigned_agency_id: Optional[str] = None
    required_equipment: Optional[str] = None
    required_personnel: int = Field(default=0)

class ChecklistItemCreate(ChecklistItemBase):
    pass

class ChecklistItemUpdate(BaseModel):
    task: Optional[str] = None
    description: Optional[str] = None
    assigned_agency_id: Optional[str] = None
    required_equipment: Optional[str] = None
    required_personnel: Optional[int] = None
    status: Optional[ChecklistItemStatus] = None
    completed_by: Optional[str] = None

class ChecklistItemResponse(ChecklistItemBase):
    id: str
    plan_id: str
    status: ChecklistItemStatus
    completed_at: Optional[datetime] = None
    completed_by: Optional[str] = None
    assigned_agency_name: Optional[str] = None

    class Config:
        from_attributes = True

# Preparedness Plan Schemas
class PreparednessPlanBase(BaseModel):
    title: str = Field(..., example="Monsoon Flood Preparedness Plan")
    description: Optional[str] = None
    risk_type: RiskType = Field(default=RiskType.MULTI_HAZARD)
    risk_zone_id: Optional[str] = None
    target_area: Optional[str] = Field(default="Tiptur Sector 4")
    priority: PlanPriority = Field(default=PlanPriority.MEDIUM)
    status: PlanStatus = Field(default=PlanStatus.DRAFT)
    responsible_agency_id: Optional[str] = None
    due_date: Optional[datetime] = None

class PreparednessPlanCreate(PreparednessPlanBase):
    initial_items: Optional[List[ChecklistItemCreate]] = None

class PreparednessPlanUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    risk_type: Optional[RiskType] = None
    risk_zone_id: Optional[str] = None
    target_area: Optional[str] = None
    priority: Optional[PlanPriority] = None
    status: Optional[PlanStatus] = None
    responsible_agency_id: Optional[str] = None
    due_date: Optional[datetime] = None

class PreparednessPlanResponse(PreparednessPlanBase):
    id: str
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    risk_zone_name: Optional[str] = None
    responsible_agency_name: Optional[str] = None
    checklist_items: List[ChecklistItemResponse] = []
    total_items: int = 0
    completed_items: int = 0
    readiness_percentage: float = 0.0

    class Config:
        from_attributes = True

class PreparednessOverviewMetrics(BaseModel):
    total_plans: int = 0
    active_plans: int = 0
    completed_plans: int = 0
    overall_readiness_pct: float = 0.0
    plans: List[PreparednessPlanResponse] = []
