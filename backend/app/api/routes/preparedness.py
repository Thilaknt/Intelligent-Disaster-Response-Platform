import json
import logging
from datetime import datetime
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, Header, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.websocket import websocket_manager
from app.models.preparedness_plan import PreparednessPlan, PreparednessChecklistItem, PlanStatus, ChecklistItemStatus
from app.models.risk_zone import RiskZone
from app.models.agency import Agency
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.schemas.preparedness import (
    PreparednessPlanCreate,
    PreparednessPlanUpdate,
    PreparednessPlanResponse,
    ChecklistItemCreate,
    ChecklistItemUpdate,
    ChecklistItemResponse,
    PreparednessOverviewMetrics,
)
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/preparedness", tags=["Preparedness Planning"])

def _enforce_admin_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN", UserRole.AGENCY_ADMIN, "AGENCY_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only authorized administrative dispatchers can modify preparedness plans."
        )

def _format_plan_response(plan: PreparednessPlan) -> PreparednessPlanResponse:
    items_res = []
    completed_count = 0
    total_count = len(plan.checklist_items)

    for item in plan.checklist_items:
        if item.status == ChecklistItemStatus.COMPLETED:
            completed_count += 1
        agency_name = item.assigned_agency.name if item.assigned_agency else None
        items_res.append(ChecklistItemResponse(
            id=item.id,
            plan_id=item.plan_id,
            task=item.task,
            description=item.description,
            assigned_agency_id=item.assigned_agency_id,
            required_equipment=item.required_equipment,
            required_personnel=item.required_personnel,
            status=item.status,
            completed_at=item.completed_at,
            completed_by=item.completed_by,
            assigned_agency_name=agency_name,
        ))

    readiness_pct = round((completed_count / total_count * 100.0), 1) if total_count > 0 else 0.0
    risk_zone_name = plan.risk_zone.name if plan.risk_zone else None
    agency_name = plan.responsible_agency.name if plan.responsible_agency else None

    return PreparednessPlanResponse(
        id=plan.id,
        title=plan.title,
        description=plan.description,
        risk_type=plan.risk_type,
        risk_zone_id=plan.risk_zone_id,
        target_area=plan.target_area,
        priority=plan.priority,
        status=plan.status,
        responsible_agency_id=plan.responsible_agency_id,
        created_by=plan.created_by,
        due_date=plan.due_date,
        created_at=plan.created_at,
        updated_at=plan.updated_at,
        risk_zone_name=risk_zone_name,
        responsible_agency_name=agency_name,
        checklist_items=items_res,
        total_items=total_count,
        completed_items=completed_count,
        readiness_percentage=readiness_pct,
    )

@router.get("/plans", response_model=PreparednessOverviewMetrics)
def list_preparedness_plans(
    status_filter: Optional[PlanStatus] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(PreparednessPlan)
    if status_filter:
        query = query.filter(PreparednessPlan.status == status_filter)

    plans = query.order_by(PreparednessPlan.created_at.desc()).all()
    formatted_plans = [_format_plan_response(p) for p in plans]

    total_plans = len(formatted_plans)
    active_plans = sum(1 for p in formatted_plans if p.status == PlanStatus.ACTIVE)
    completed_plans = sum(1 for p in formatted_plans if p.status == PlanStatus.COMPLETED)

    total_checklist_items = sum(p.total_items for p in formatted_plans)
    completed_checklist_items = sum(p.completed_items for p in formatted_plans)
    overall_readiness = round((completed_checklist_items / total_checklist_items * 100.0), 1) if total_checklist_items > 0 else 0.0

    return PreparednessOverviewMetrics(
        total_plans=total_plans,
        active_plans=active_plans,
        completed_plans=completed_plans,
        overall_readiness_pct=overall_readiness,
        plans=formatted_plans,
    )

@router.get("/plans/{plan_id}", response_model=PreparednessPlanResponse)
def get_preparedness_plan(plan_id: str, db: Session = Depends(get_db)):
    plan = db.query(PreparednessPlan).filter(PreparednessPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail=f"Preparedness plan '{plan_id}' not found")
    return _format_plan_response(plan)

@router.post("/plans", response_model=PreparednessPlanResponse, status_code=status.HTTP_201_CREATED)
async def create_preparedness_plan(
    payload: PreparednessPlanCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    plan = PreparednessPlan(
        title=payload.title,
        description=payload.description,
        risk_type=payload.risk_type,
        risk_zone_id=payload.risk_zone_id,
        target_area=payload.target_area,
        priority=payload.priority,
        status=payload.status,
        responsible_agency_id=payload.responsible_agency_id,
        due_date=payload.due_date,
        created_by=actor_id,
    )
    db.add(plan)
    db.flush()

    if payload.initial_items:
        for item_data in payload.initial_items:
            item = PreparednessChecklistItem(
                plan_id=plan.id,
                task=item_data.task,
                description=item_data.description,
                assigned_agency_id=item_data.assigned_agency_id,
                required_equipment=item_data.required_equipment,
                required_personnel=item_data.required_personnel,
                status=ChecklistItemStatus.PENDING,
            )
            db.add(item)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="PREPAREDNESS_PLAN_CREATED",
        entity_type="PreparednessPlan",
        entity_id=plan.id,
        details=f"Created preparedness plan '{plan.title}' (Priority: {plan.priority.value}, Status: {plan.status.value})",
        meta_data=json.dumps({"title": plan.title, "priority": plan.priority.value, "status": plan.status.value})
    )
    db.add(audit)

    db.commit()
    db.refresh(plan)

    try:
        await websocket_manager.broadcast({
            "event": "preparedness.created",
            "timestamp": datetime.utcnow().isoformat(),
            "plan": {"id": plan.id, "title": plan.title, "status": plan.status.value}
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on preparedness.created: {ws_err}")

    return _format_plan_response(plan)

@router.patch("/plans/{plan_id}", response_model=PreparednessPlanResponse)
async def update_preparedness_plan(
    plan_id: str,
    payload: PreparednessPlanUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    plan = db.query(PreparednessPlan).filter(PreparednessPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail=f"Preparedness plan '{plan_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        setattr(plan, k, v)
    plan.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="PREPAREDNESS_PLAN_UPDATED",
        entity_type="PreparednessPlan",
        entity_id=plan.id,
        details=f"Updated preparedness plan '{plan.title}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(plan)

    try:
        await websocket_manager.broadcast({
            "event": "preparedness.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "plan": {"id": plan.id, "title": plan.title, "status": plan.status.value}
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on preparedness.updated: {ws_err}")

    return _format_plan_response(plan)

@router.post("/plans/{plan_id}/checklist", response_model=ChecklistItemResponse, status_code=status.HTTP_201_CREATED)
async def add_checklist_item(
    plan_id: str,
    payload: ChecklistItemCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)

    plan = db.query(PreparednessPlan).filter(PreparednessPlan.id == plan_id).first()
    if not plan:
        raise HTTPException(status_code=404, detail=f"Preparedness plan '{plan_id}' not found")

    item = PreparednessChecklistItem(
        plan_id=plan.id,
        task=payload.task,
        description=payload.description,
        assigned_agency_id=payload.assigned_agency_id,
        required_equipment=payload.required_equipment,
        required_personnel=payload.required_personnel,
        status=ChecklistItemStatus.PENDING,
    )
    db.add(item)
    db.commit()
    db.refresh(item)

    try:
        await websocket_manager.broadcast({
            "event": "preparedness.checklist.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "plan_id": plan_id,
            "item_id": item.id,
            "status": item.status.value,
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on checklist addition: {ws_err}")

    agency_name = item.assigned_agency.name if item.assigned_agency else None
    return ChecklistItemResponse(
        id=item.id,
        plan_id=item.plan_id,
        task=item.task,
        description=item.description,
        assigned_agency_id=item.assigned_agency_id,
        required_equipment=item.required_equipment,
        required_personnel=item.required_personnel,
        status=item.status,
        completed_at=item.completed_at,
        completed_by=item.completed_by,
        assigned_agency_name=agency_name,
    )

@router.patch("/checklist/{item_id}", response_model=ChecklistItemResponse)
async def update_checklist_item(
    item_id: str,
    payload: ChecklistItemUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    item = db.query(PreparednessChecklistItem).filter(PreparednessChecklistItem.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail=f"Checklist item '{item_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    if "status" in update_data and update_data["status"] == ChecklistItemStatus.COMPLETED and item.status != ChecklistItemStatus.COMPLETED:
        item.completed_at = datetime.utcnow()
        if actor_id:
            item.completed_by = actor_id

    for k, v in update_data.items():
        setattr(item, k, v)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="PREPAREDNESS_CHECKLIST_UPDATED",
        entity_type="PreparednessChecklistItem",
        entity_id=item.id,
        details=f"Updated task '{item.task}' to status '{item.status.value}'",
        meta_data=json.dumps({"task": item.task, "status": item.status.value})
    )
    db.add(audit)

    db.commit()
    db.refresh(item)

    try:
        await websocket_manager.broadcast({
            "event": "preparedness.checklist.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "plan_id": item.plan_id,
            "item_id": item.id,
            "status": item.status.value,
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on checklist update: {ws_err}")

    agency_name = item.assigned_agency.name if item.assigned_agency else None
    return ChecklistItemResponse(
        id=item.id,
        plan_id=item.plan_id,
        task=item.task,
        description=item.description,
        assigned_agency_id=item.assigned_agency_id,
        required_equipment=item.required_equipment,
        required_personnel=item.required_personnel,
        status=item.status,
        completed_at=item.completed_at,
        completed_by=item.completed_by,
        assigned_agency_name=agency_name,
    )
