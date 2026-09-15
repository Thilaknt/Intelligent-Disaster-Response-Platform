from pydantic import BaseModel
from typing import Optional
from app.schemas.user import UserResponse

class AdminRegisterRequest(BaseModel):
    name: str
    email: str
    phone: Optional[str] = None
    password: str

class LoginRequest(BaseModel):
    email: str
    password: str

class AuthStatusResponse(BaseModel):
    admin_exists: bool
    registration_open: bool

class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse
