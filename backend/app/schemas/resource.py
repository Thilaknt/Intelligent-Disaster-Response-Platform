from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.models.equipment import EquipmentStatus

class ResourceBase(BaseModel):
    agency_id: str
    name: str
    category: str
    total_quantity: int
    available_quantity: int
    min_threshold: int = 3
    unit_label: str = "Units"

class ResourceUpdate(BaseModel):
    available_quantity: Optional[int] = None
    delta: Optional[int] = None

class ResourceResponse(ResourceBase):
    id: str
    is_low_stock: bool
    status: EquipmentStatus
    updated_at: datetime
    model_config = ConfigDict(from_attributes=True)
