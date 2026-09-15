import json
import logging
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.websocket import websocket_manager
from app.models.relief import ReliefRequest, ReliefType, ReliefPriority, ReliefStatus
from app.models.shelter import EvacuationShelter, PrePositionedResource
from app.models.user import User, UserRole
from app.models.agency import Agency
from app.models.audit_log import AuditLog
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.relief import (
    ReliefRequestCreate,
    ReliefRequestUpdate,
    ReliefAllocatePayload,
    ReliefDistributePayload,
    ReliefRequestResponse,
)
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/relief", tags=["Relief Requests & Distribution"])

def _enforce_admin_or_agency_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN", UserRole.AGENCY_ADMIN, "AGENCY_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities or registered agencies can manage relief requests and distribution."
        )

def _format_relief_response(r: ReliefRequest) -> ReliefRequestResponse:
    shelter_name = r.shelter.name if r.shelter else None
    agency_name = r.requesting_agency.name if r.requesting_agency else None
    remaining_alloc = max(0, r.quantity_allocated - r.quantity_distributed)
    
    return ReliefRequestResponse(
        id=r.id,
        incident_id=r.incident_id,
        damage_assessment_id=r.damage_assessment_id,
        shelter_id=r.shelter_id,
        resource_id=r.resource_id,
        requester_id=r.requester_id,
        requesting_agency_id=r.requesting_agency_id,
        location=r.location,
        relief_type=r.relief_type,
        item_name=r.item_name,
        quantity_requested=r.quantity_requested,
        quantity_allocated=r.quantity_allocated,
        quantity_distributed=r.quantity_distributed,
        unit=r.unit,
        priority=r.priority,
        status=r.status,
        notes=r.notes,
        requested_at=r.requested_at,
        allocated_at=r.allocated_at,
        distributed_at=r.distributed_at,
        created_at=r.created_at,
        updated_at=r.updated_at,
        shelter_name=shelter_name,
        requesting_agency_name=agency_name,
        remaining_allocated=remaining_alloc,
    )

@router.get("/requests", response_model=List[ReliefRequestResponse])
def list_relief_requests(
    status_filter: Optional[ReliefStatus] = Query(None),
    relief_type: Optional[ReliefType] = Query(None),
    priority: Optional[ReliefPriority] = Query(None),
    incident_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(ReliefRequest)
    if status_filter:
        query = query.filter(ReliefRequest.status == status_filter)
    if relief_type:
        query = query.filter(ReliefRequest.relief_type == relief_type)
    if priority:
        query = query.filter(ReliefRequest.priority == priority)
    if incident_id:
        query = query.filter(ReliefRequest.incident_id == incident_id)

    requests = query.order_by(ReliefRequest.created_at.desc()).all()
    return [_format_relief_response(r) for r in requests]

@router.get("/requests/{request_id}", response_model=ReliefRequestResponse)
def get_relief_request(request_id: str, db: Session = Depends(get_db)):
    r = db.query(ReliefRequest).filter(ReliefRequest.id == request_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Relief request '{request_id}' not found")
    return _format_relief_response(r)

@router.post("/requests", response_model=ReliefRequestResponse, status_code=status.HTTP_201_CREATED)
async def create_relief_request(
    payload: ReliefRequestCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    # Validate non-negative quantities
    if payload.quantity_requested < 1:
        raise HTTPException(status_code=400, detail="quantity_requested must be at least 1")

    rel_req = ReliefRequest(
        incident_id=payload.incident_id,
        damage_assessment_id=payload.damage_assessment_id,
        shelter_id=payload.shelter_id,
        resource_id=payload.resource_id,
        requester_id=actor_id,
        requesting_agency_id=payload.requesting_agency_id,
        location=payload.location,
        relief_type=payload.relief_type,
        item_name=payload.item_name,
        quantity_requested=payload.quantity_requested,
        quantity_allocated=0,
        quantity_distributed=0,
        unit=payload.unit,
        priority=payload.priority,
        status=ReliefStatus.REQUESTED,
        notes=payload.notes,
        requested_at=datetime.utcnow()
    )
    db.add(rel_req)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RELIEF_REQUEST_CREATED",
        entity_type="ReliefRequest",
        entity_id=rel_req.id,
        details=f"Created relief request for '{rel_req.item_name}' ({rel_req.quantity_requested} {rel_req.unit})",
        meta_data=json.dumps({"item_name": rel_req.item_name, "quantity_requested": rel_req.quantity_requested})
    )
    db.add(audit)

    db.commit()
    db.refresh(rel_req)

    try:
        await websocket_manager.broadcast({
            "event": "relief_request.created",
            "timestamp": datetime.utcnow().isoformat(),
            "relief_request": _format_relief_response(rel_req).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on relief_request.created: {ws_err}")

    return _format_relief_response(rel_req)

@router.patch("/requests/{request_id}", response_model=ReliefRequestResponse)
async def update_relief_request(
    request_id: str,
    payload: ReliefRequestUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = db.query(ReliefRequest).filter(ReliefRequest.id == request_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Relief request '{request_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        if isinstance(v, int) and v < 0:
            raise HTTPException(status_code=400, detail=f"Field '{k}' cannot be negative")
        setattr(r, k, v)

    # Enforce quantity rules: distributed <= allocated <= requested
    if r.quantity_allocated > r.quantity_requested:
        raise HTTPException(status_code=400, detail=f"quantity_allocated ({r.quantity_allocated}) cannot exceed quantity_requested ({r.quantity_requested})")
    if r.quantity_distributed > r.quantity_allocated:
        raise HTTPException(status_code=400, detail=f"quantity_distributed ({r.quantity_distributed}) cannot exceed quantity_allocated ({r.quantity_allocated})")

    r.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RELIEF_REQUEST_UPDATED",
        entity_type="ReliefRequest",
        entity_id=r.id,
        details=f"Updated relief request '{r.item_name}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(r)

    try:
        await websocket_manager.broadcast({
            "event": "relief_request.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "relief_request": _format_relief_response(r).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on relief_request.updated: {ws_err}")

    return _format_relief_response(r)

@router.post("/requests/{request_id}/approve", response_model=ReliefRequestResponse)
async def approve_relief_request(
    request_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = db.query(ReliefRequest).filter(ReliefRequest.id == request_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Relief request '{request_id}' not found")

    now_ts = datetime.utcnow()
    r.status = ReliefStatus.APPROVED
    r.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RELIEF_REQUEST_APPROVED",
        entity_type="ReliefRequest",
        entity_id=r.id,
        details=f"Approved relief request for '{r.item_name}' ({r.quantity_requested} {r.unit})",
        meta_data=json.dumps({"status": r.status.value, "approved_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(r)

    try:
        await websocket_manager.broadcast({
            "event": "relief_request.approved",
            "timestamp": now_ts.isoformat(),
            "relief_request": _format_relief_response(r).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on relief_request.approved: {ws_err}")

    return _format_relief_response(r)

@router.post("/requests/{request_id}/allocate", response_model=ReliefRequestResponse)
async def allocate_relief_resources(
    request_id: str,
    payload: ReliefAllocatePayload,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    Allocates relief items from resource inventory to request.
    Enforces quantity rules: allocated <= requested, and allocated <= available_resource_stock.
    """
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = db.query(ReliefRequest).filter(ReliefRequest.id == request_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Relief request '{request_id}' not found")

    alloc_qty = payload.alloc_qty
    new_allocated = r.quantity_allocated + alloc_qty
    if new_allocated > r.quantity_requested:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot allocate {alloc_qty} units! Total allocated ({new_allocated}) would exceed requested ({r.quantity_requested})."
        )

    # Connect to existing PrePositionedResource inventory if linked
    target_resource_id = payload.resource_id or r.resource_id
    if target_resource_id:
        res_item = db.query(PrePositionedResource).filter(PrePositionedResource.id == target_resource_id).first()
        if res_item:
            if res_item.quantity < alloc_qty:
                raise HTTPException(
                    status_code=400,
                    detail=f"Resource inventory stock insufficient! Available: {res_item.quantity} {res_item.unit}, Attempted Allocation: {alloc_qty} {res_item.unit}."
                )
            # Deduct allocated stock from pre-positioned inventory
            res_item.quantity -= alloc_qty
            res_item.updated_at = datetime.utcnow()
            r.resource_id = res_item.id

    now_ts = datetime.utcnow()
    r.quantity_allocated = new_allocated
    r.allocated_at = now_ts
    r.status = ReliefStatus.ALLOCATED
    r.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RELIEF_REQUEST_ALLOCATED",
        entity_type="ReliefRequest",
        entity_id=r.id,
        details=f"Allocated {alloc_qty} {r.unit} for relief request '{r.item_name}' (Total Allocated: {r.quantity_allocated}/{r.quantity_requested})",
        meta_data=json.dumps({"quantity_allocated": r.quantity_allocated, "allocated_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(r)

    try:
        await websocket_manager.broadcast({
            "event": "relief_request.allocated",
            "timestamp": now_ts.isoformat(),
            "relief_request": _format_relief_response(r).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on relief_request.allocated: {ws_err}")

    return _format_relief_response(r)

@router.post("/requests/{request_id}/distribute", response_model=ReliefRequestResponse)
async def mark_relief_distributed(
    request_id: str,
    payload: ReliefDistributePayload,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    """
    Marks relief items as distributed to beneficiaries.
    Enforces quantity rule: distributed <= allocated.
    """
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    r = db.query(ReliefRequest).filter(ReliefRequest.id == request_id).first()
    if not r:
        raise HTTPException(status_code=404, detail=f"Relief request '{request_id}' not found")

    distrib_qty = payload.distrib_qty
    new_distributed = r.quantity_distributed + distrib_qty
    if new_distributed > r.quantity_allocated:
        raise HTTPException(
            status_code=400,
            detail=f"Cannot distribute {distrib_qty} units! Total distributed ({new_distributed}) would exceed allocated ({r.quantity_allocated})."
        )

    now_ts = datetime.utcnow()
    r.quantity_distributed = new_distributed
    r.distributed_at = now_ts
    
    if r.quantity_distributed >= r.quantity_requested:
        r.status = ReliefStatus.FULFILLED
    else:
        r.status = ReliefStatus.IN_DISTRIBUTION
    
    r.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RELIEF_REQUEST_DISTRIBUTED",
        entity_type="ReliefRequest",
        entity_id=r.id,
        details=f"Distributed {payload.quantity} {r.unit} for relief request '{r.item_name}' (Total Distributed: {r.quantity_distributed}/{r.quantity_allocated})",
        meta_data=json.dumps({"quantity_distributed": r.quantity_distributed, "distributed_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(r)

    try:
        await websocket_manager.broadcast({
            "event": "relief_request.distributed",
            "timestamp": now_ts.isoformat(),
            "relief_request": _format_relief_response(r).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on relief_request.distributed: {ws_err}")

    return _format_relief_response(r)
