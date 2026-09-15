from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import Optional
from app.models.user import UserRole

class UserBase(BaseModel):
    name: str
    phone: Optional[str] = None
    email: Optional[str] = None
    role: UserRole = UserRole.CITIZEN
    agency_id: Optional[str] = None

class UserCreate(UserBase):
    pass

class UserResponse(UserBase):
    id: str
    is_active: bool
    agency_name: Optional[str] = None
    responder_id: Optional[str] = None
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)
