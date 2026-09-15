import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import hash_password, verify_password, create_access_token, get_current_user
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.auth import AdminRegisterRequest, LoginRequest, AuthResponse, AuthStatusResponse
from app.schemas.user import UserResponse

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication & Identity"])

def format_user_response(user: User) -> UserResponse:
    agency_id = user.agency_id
    agency_name = user.agency.name if user.agency else None
    responder_id = None
    if getattr(user, "responder", None):
        responder_id = user.responder.id
        if not agency_id:
            agency_id = user.responder.agency_id
        if not agency_name and user.responder.agency:
            agency_name = user.responder.agency.name
            
    return UserResponse(
        id=user.id,
        name=user.name,
        phone=user.phone,
        email=user.email,
        role=user.role,
        agency_id=agency_id,
        agency_name=agency_name,
        responder_id=responder_id,
        is_active=user.is_active,
        created_at=user.created_at,
    )

@router.get("/status", response_model=AuthStatusResponse)
def get_auth_status(db: Session = Depends(get_db)):
    """
    Check if an administrator account is already provisioned in the database.
    Used by client apps to determine whether initial admin setup is available.
    """
    admin_exists = db.query(User).filter(
        User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
    ).first() is not None

    return AuthStatusResponse(
        admin_exists=admin_exists,
        registration_open=not admin_exists
    )

@router.post("/admin/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register_initial_admin(payload: AdminRegisterRequest, db: Session = Depends(get_db)):
    """
    Initial Administrator Provisioning:
    IF no Admin exists, provisions the initial system administrator.
    IF an Admin already exists, server-side rejects further registration with HTTP 403.
    """
    existing_admin = db.query(User).filter(
        User.role.in_([UserRole.ADMIN, UserRole.SUPER_ADMIN])
    ).first()

    if existing_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin registration is closed. An administrator account is already provisioned."
        )

    # Check for existing user with same email
    existing_email = db.query(User).filter(User.email == payload.email).first()
    if existing_email:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A user with this email address already exists."
        )

    # Securely hash the password using Argon2id
    pwd_hash = hash_password(payload.password)

    new_admin = User(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        password_hash=pwd_hash,
        role=UserRole.ADMIN,
        is_active=True
    )
    db.add(new_admin)
    db.commit()
    db.refresh(new_admin)

    # Record security audit log (never logging password or hash)
    audit = AuditLog(
        actor_user_id=new_admin.id,
        action="FIRST_ADMIN_CREATED",
        entity_type="User",
        entity_id=new_admin.id,
        details=f"Initial system administrator '{new_admin.name}' ({new_admin.email}) registered successfully.",
        meta_data=f'{{"email": "{new_admin.email}", "role": "ADMIN"}}'
    )
    db.add(audit)
    db.commit()

    token = create_access_token(data={
        "sub": new_admin.id,
        "role": new_admin.role.value,
        "email": new_admin.email,
        "name": new_admin.name,
    })

    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=format_user_response(new_admin)
    )

@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    """
    Authenticate an existing Administrator, Agency User, or Registered Responder.
    Verifies Argon2id password hash and returns JWT session token.
    """
    user = db.query(User).filter(User.email == payload.email).first()
    if not user or not user.password_hash or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Please contact an administrator."
        )

    user_resp = format_user_response(user)

    # Issue JWT token
    token = create_access_token(data={
        "sub": user.id,
        "role": user.role.value,
        "email": user.email,
        "name": user.name,
        "agency_id": user_resp.agency_id,
        "responder_id": user_resp.responder_id,
    })

    audit = AuditLog(
        actor_user_id=user.id,
        action="USER_LOGIN",
        entity_type="User",
        entity_id=user.id,
        details=f"User {user.name} ({user.role.value}) logged in successfully."
    )
    db.add(audit)
    db.commit()

    return AuthResponse(
        access_token=token,
        token_type="bearer",
        user=user_resp
    )

@router.get("/me", response_model=UserResponse)
def get_current_profile(current_user: User = Depends(get_current_user)):
    """
    Get profile information of currently authenticated Admin or Responder.
    """
    return format_user_response(current_user)
