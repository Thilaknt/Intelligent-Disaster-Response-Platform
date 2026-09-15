import json
import logging
from datetime import datetime
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Header, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.websocket import websocket_manager
from app.models.recovery import RecoveryTask, RecoveryTaskType, RecoveryTaskStatus, RecoveryPriority
from app.models.agency import Agency
from app.models.user import User, UserRole
from app.models.audit_log import AuditLog
from app.models.notification import (
    Notification,
    NotificationType,
    NotificationChannel,
    NotificationDeliveryStatus
)
from app.schemas.recovery import (
    RecoveryTaskCreate,
    RecoveryTaskUpdate,
    RecoveryTaskResponse,
    RecoveryOverviewMetrics,
)
from app.api.routes.assignments import get_optional_user

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/recovery", tags=["Recovery Task Management"])

def _enforce_admin_or_agency_authorization(current_user: Optional[User], x_user_role: Optional[str]):
    role = current_user.role if current_user else x_user_role
    if role not in [UserRole.ADMIN, UserRole.SUPER_ADMIN, "ADMIN", "SUPER_ADMIN", UserRole.AGENCY_ADMIN, "AGENCY_ADMIN"]:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Forbidden: Only administrative authorities or responsible agencies can manage recovery tasks."
        )

def _format_task_response(t: RecoveryTask) -> RecoveryTaskResponse:
    agency_name = t.responsible_agency.name if t.responsible_agency else None
    assignee_name = t.assignee.name if t.assignee else None
    return RecoveryTaskResponse(
        id=t.id,
        incident_id=t.incident_id,
        damage_assessment_id=t.damage_assessment_id,
        title=t.title,
        description=t.description,
        task_type=t.task_type,
        responsible_agency_id=t.responsible_agency_id,
        assigned_to=t.assigned_to,
        priority=t.priority,
        status=t.status,
        progress_percent=t.progress_percent,
        target_date=t.target_date,
        started_at=t.started_at,
        completed_at=t.completed_at,
        notes=t.notes,
        created_by=t.created_by,
        created_at=t.created_at,
        updated_at=t.updated_at,
        responsible_agency_name=agency_name,
        assignee_name=assignee_name,
    )

@router.get("/tasks", response_model=RecoveryOverviewMetrics)
def list_recovery_tasks(
    status_filter: Optional[RecoveryTaskStatus] = Query(None),
    task_type: Optional[RecoveryTaskType] = Query(None),
    priority: Optional[RecoveryPriority] = Query(None),
    agency_id: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(RecoveryTask)
    if status_filter:
        query = query.filter(RecoveryTask.status == status_filter)
    if task_type:
        query = query.filter(RecoveryTask.task_type == task_type)
    if priority:
        query = query.filter(RecoveryTask.priority == priority)
    if agency_id:
        query = query.filter(RecoveryTask.responsible_agency_id == agency_id)

    tasks = query.order_by(RecoveryTask.created_at.desc()).all()
    
    # Calculate overall recovery metrics directly from DB
    total = len(tasks)
    completed = sum(1 for t in tasks if t.status == RecoveryTaskStatus.COMPLETED)
    in_progress = sum(1 for t in tasks if t.status == RecoveryTaskStatus.IN_PROGRESS)
    planned = sum(1 for t in tasks if t.status == RecoveryTaskStatus.PLANNED or t.status == RecoveryTaskStatus.ASSIGNED)
    blocked = sum(1 for t in tasks if t.status == RecoveryTaskStatus.BLOCKED)
    
    overall_pct = round((completed / total) * 100.0, 1) if total > 0 else 0.0

    return RecoveryOverviewMetrics(
        total_tasks=total,
        completed_tasks=completed,
        in_progress_tasks=in_progress,
        planned_tasks=planned,
        blocked_tasks=blocked,
        overall_recovery_pct=overall_pct,
        tasks=[_format_task_response(t) for t in tasks]
    )

@router.get("/tasks/{task_id}", response_model=RecoveryTaskResponse)
def get_recovery_task(task_id: str, db: Session = Depends(get_db)):
    t = db.query(RecoveryTask).filter(RecoveryTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail=f"Recovery task '{task_id}' not found")
    return _format_task_response(t)

@router.post("/tasks", response_model=RecoveryTaskResponse, status_code=status.HTTP_201_CREATED)
async def create_recovery_task(
    payload: RecoveryTaskCreate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    # Validate progress bounds
    progress = max(0, min(100, payload.progress_percent))
    initial_status = payload.status or RecoveryTaskStatus.PLANNED
    if progress == 100:
        initial_status = RecoveryTaskStatus.COMPLETED

    task = RecoveryTask(
        incident_id=payload.incident_id,
        damage_assessment_id=payload.damage_assessment_id,
        title=payload.title,
        description=payload.description,
        task_type=payload.task_type,
        responsible_agency_id=payload.responsible_agency_id,
        assigned_to=payload.assigned_to,
        priority=payload.priority,
        status=initial_status,
        progress_percent=progress,
        target_date=payload.target_date,
        notes=payload.notes,
        created_by=actor_id,
    )
    db.add(task)

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RECOVERY_TASK_CREATED",
        entity_type="RecoveryTask",
        entity_id=task.id,
        details=f"Created recovery task '{task.title}' (Type: {task.task_type.value}, Priority: {task.priority.value})",
        meta_data=json.dumps({"title": task.title, "task_type": task.task_type.value})
    )
    db.add(audit)

    db.commit()
    db.refresh(task)

    try:
        await websocket_manager.broadcast({
            "event": "recovery_task.created",
            "timestamp": datetime.utcnow().isoformat(),
            "recovery_task": _format_task_response(task).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on recovery_task.created: {ws_err}")

    return _format_task_response(task)

@router.patch("/tasks/{task_id}", response_model=RecoveryTaskResponse)
async def update_recovery_task(
    task_id: str,
    payload: RecoveryTaskUpdate,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    t = db.query(RecoveryTask).filter(RecoveryTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail=f"Recovery task '{task_id}' not found")

    update_data = payload.dict(exclude_unset=True)
    for k, v in update_data.items():
        if k == "progress_percent" and v is not None:
            if v < 0 or v > 100:
                raise HTTPException(status_code=400, detail="progress_percent must be between 0 and 100")
            if v == 100:
                t.status = RecoveryTaskStatus.COMPLETED
                t.completed_at = datetime.utcnow()
        setattr(t, k, v)

    # Progress rule check: COMPLETED requires 100% progress
    if t.status == RecoveryTaskStatus.COMPLETED and t.progress_percent < 100:
        t.progress_percent = 100

    t.updated_at = datetime.utcnow()

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RECOVERY_TASK_UPDATED",
        entity_type="RecoveryTask",
        entity_id=t.id,
        details=f"Updated recovery task '{t.title}'",
        meta_data=json.dumps(update_data, default=str)
    )
    db.add(audit)

    db.commit()
    db.refresh(t)

    try:
        await websocket_manager.broadcast({
            "event": "recovery_task.updated",
            "timestamp": datetime.utcnow().isoformat(),
            "recovery_task": _format_task_response(t).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on recovery_task.updated: {ws_err}")

    return _format_task_response(t)

@router.post("/tasks/{task_id}/start", response_model=RecoveryTaskResponse)
async def start_recovery_task(
    task_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    t = db.query(RecoveryTask).filter(RecoveryTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail=f"Recovery task '{task_id}' not found")

    now_ts = datetime.utcnow()
    t.status = RecoveryTaskStatus.IN_PROGRESS
    if t.progress_percent == 0:
        t.progress_percent = 25
    t.started_at = now_ts
    t.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RECOVERY_TASK_STARTED",
        entity_type="RecoveryTask",
        entity_id=t.id,
        details=f"Started execution of recovery task '{t.title}'",
        meta_data=json.dumps({"status": t.status.value, "started_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(t)

    try:
        await websocket_manager.broadcast({
            "event": "recovery_task.started",
            "timestamp": now_ts.isoformat(),
            "recovery_task": _format_task_response(t).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on recovery_task.started: {ws_err}")

    return _format_task_response(t)

@router.post("/tasks/{task_id}/complete", response_model=RecoveryTaskResponse)
async def complete_recovery_task(
    task_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    t = db.query(RecoveryTask).filter(RecoveryTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail=f"Recovery task '{task_id}' not found")

    now_ts = datetime.utcnow()
    t.status = RecoveryTaskStatus.COMPLETED
    t.progress_percent = 100
    t.completed_at = now_ts
    t.updated_at = now_ts

    # Admin Notification on task completion
    admin_user = db.query(User).filter(User.role == UserRole.ADMIN).first()
    if admin_user:
        db.add(Notification(
            recipient_user_id=admin_user.id,
            channel=NotificationChannel.IN_APP,
            delivery_status=NotificationDeliveryStatus.DELIVERED,
            notification_type=NotificationType.ADMIN_ALERT,
            title=f"✅ RECOVERY TASK COMPLETED: {t.title}",
            message=f"Recovery task '{t.title}' reached 100% completion.",
        ))

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RECOVERY_TASK_COMPLETED",
        entity_type="RecoveryTask",
        entity_id=t.id,
        details=f"Completed recovery task '{t.title}' (Progress: 100%)",
        meta_data=json.dumps({"status": t.status.value, "completed_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(t)

    try:
        await websocket_manager.broadcast({
            "event": "recovery_task.completed",
            "timestamp": now_ts.isoformat(),
            "recovery_task": _format_task_response(t).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on recovery_task.completed: {ws_err}")

    return _format_task_response(t)

@router.post("/tasks/{task_id}/block", response_model=RecoveryTaskResponse)
async def block_recovery_task(
    task_id: str,
    current_user: Optional[User] = Depends(get_optional_user),
    x_user_role: Optional[str] = Header(None),
    db: Session = Depends(get_db)
):
    _enforce_admin_or_agency_authorization(current_user, x_user_role)
    actor_id = current_user.id if current_user else None

    t = db.query(RecoveryTask).filter(RecoveryTask.id == task_id).first()
    if not t:
        raise HTTPException(status_code=404, detail=f"Recovery task '{task_id}' not found")

    now_ts = datetime.utcnow()
    t.status = RecoveryTaskStatus.BLOCKED
    t.updated_at = now_ts

    audit = AuditLog(
        actor_user_id=actor_id,
        action="RECOVERY_TASK_BLOCKED",
        entity_type="RecoveryTask",
        entity_id=t.id,
        details=f"Marked recovery task '{t.title}' as BLOCKED",
        meta_data=json.dumps({"status": t.status.value, "blocked_at": now_ts.isoformat()})
    )
    db.add(audit)

    db.commit()
    db.refresh(t)

    try:
        await websocket_manager.broadcast({
            "event": "recovery_task.blocked",
            "timestamp": now_ts.isoformat(),
            "recovery_task": _format_task_response(t).dict(default=str)
        })
    except Exception as ws_err:
        logger.warning(f"WebSocket broadcast error on recovery_task.blocked: {ws_err}")

    return _format_task_response(t)
