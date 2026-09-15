from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field
from app.models.recovery import RecoveryTaskType, RecoveryTaskStatus, RecoveryPriority

class RecoveryTaskBase(BaseModel):
    incident_id: Optional[str] = None
    damage_assessment_id: Optional[str] = None
    title: str = Field(..., example="Reconstruct Dewatering Culvert at Sector 4")
    description: Optional[str] = None
    task_type: RecoveryTaskType = Field(default=RecoveryTaskType.INFRASTRUCTURE_REPAIR)
    responsible_agency_id: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: RecoveryPriority = Field(default=RecoveryPriority.MEDIUM)
    progress_percent: int = Field(default=0, ge=0, le=100)
    target_date: Optional[datetime] = None
    notes: Optional[str] = None

class RecoveryTaskCreate(RecoveryTaskBase):
    status: Optional[RecoveryTaskStatus] = Field(default=RecoveryTaskStatus.PLANNED)

class RecoveryTaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    task_type: Optional[RecoveryTaskType] = None
    responsible_agency_id: Optional[str] = None
    assigned_to: Optional[str] = None
    priority: Optional[RecoveryPriority] = None
    status: Optional[RecoveryTaskStatus] = None
    progress_percent: Optional[int] = Field(default=None, ge=0, le=100)
    target_date: Optional[datetime] = None
    notes: Optional[str] = None

class RecoveryTaskResponse(RecoveryTaskBase):
    id: str
    status: RecoveryTaskStatus
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    created_by: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    responsible_agency_name: Optional[str] = None
    assignee_name: Optional[str] = None

    class Config:
        from_attributes = True

class RecoveryOverviewMetrics(BaseModel):
    total_tasks: int
    completed_tasks: int
    in_progress_tasks: int
    planned_tasks: int
    blocked_tasks: int
    overall_recovery_pct: float
    tasks: List[RecoveryTaskResponse]
