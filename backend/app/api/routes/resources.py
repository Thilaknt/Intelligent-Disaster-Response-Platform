from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.core.database import get_db
from app.models.equipment import Equipment, EquipmentStatus
from app.schemas.resource import ResourceUpdate, ResourceResponse

router = APIRouter(prefix="/resources", tags=["Resources"])

@router.get("", response_model=List[ResourceResponse])
def list_resources(db: Session = Depends(get_db)):
    return db.query(Equipment).all()

@router.patch("/{resource_id}", response_model=ResourceResponse)
def update_resource(resource_id: str, payload: ResourceUpdate, db: Session = Depends(get_db)):
    res = db.query(Equipment).filter(Equipment.id == resource_id).first()
    if not res:
        raise HTTPException(status_code=404, detail="Resource equipment not found")

    if payload.available_quantity is not None:
        res.available_quantity = payload.available_quantity
    elif payload.delta is not None:
        res.available_quantity = max(0, min(res.total_quantity, res.available_quantity + payload.delta))

    res.is_low_stock = res.available_quantity <= res.min_threshold
    res.status = EquipmentStatus.LOW if res.is_low_stock else EquipmentStatus.AVAILABLE

    db.commit()
    db.refresh(res)
    return res
