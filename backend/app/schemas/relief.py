from datetime import datetime
from typing import Optional
from pydantic import BaseModel, Field, model_validator
from app.models.relief import ReliefType, ReliefPriority, ReliefStatus

class ReliefRequestBase(BaseModel):
    incident_id: Optional[str] = None
    damage_assessment_id: Optional[str] = None
    shelter_id: Optional[str] = None
    resource_id: Optional[str] = None
    requesting_agency_id: Optional[str] = None
    location: str = Field(default="Tiptur Disaster Relief Sector")
    relief_type: ReliefType = Field(default=ReliefType.FOOD)
    item_name: str = Field(..., example="Emergency Packaged Food Rations")
    quantity_requested: int = Field(default=1, ge=1)
    quantity_allocated: int = Field(default=0, ge=0)
    quantity_distributed: int = Field(default=0, ge=0)
    unit: str = Field(default="units", example="packs")
    priority: ReliefPriority = Field(default=ReliefPriority.MEDIUM)
    notes: Optional[str] = None

class ReliefRequestCreate(ReliefRequestBase):
    pass

class ReliefRequestUpdate(BaseModel):
    location: Optional[str] = None
    relief_type: Optional[ReliefType] = None
    item_name: Optional[str] = None
    quantity_requested: Optional[int] = Field(default=None, ge=1)
    quantity_allocated: Optional[int] = Field(default=None, ge=0)
    quantity_distributed: Optional[int] = Field(default=None, ge=0)
    unit: Optional[str] = None
    priority: Optional[ReliefPriority] = None
    status: Optional[ReliefStatus] = None
    notes: Optional[str] = None

class ReliefAllocatePayload(BaseModel):
    quantity: Optional[int] = Field(default=None, description="Quantity of relief items to allocate")
    quantity_allocated: Optional[int] = Field(default=None, description="Quantity of relief items to allocate")
    resource_id: Optional[str] = Field(default=None, description="Optional linked PrePositionedResource ID")

    @property
    def alloc_qty(self) -> int:
        return self.quantity or self.quantity_allocated or 0

class ReliefDistributePayload(BaseModel):
    quantity: Optional[int] = Field(default=None, description="Quantity of relief items to mark as distributed")
    quantity_distributed: Optional[int] = Field(default=None, description="Quantity of relief items to mark as distributed")

    @property
    def distrib_qty(self) -> int:
        return self.quantity or self.quantity_distributed or 0

class ReliefRequestResponse(ReliefRequestBase):
    id: str
    requester_id: Optional[str] = None
    status: ReliefStatus
    requested_at: datetime
    allocated_at: Optional[datetime] = None
    distributed_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    shelter_name: Optional[str] = None
    requesting_agency_name: Optional[str] = None
    remaining_allocated: int = 0

    class Config:
        from_attributes = True
