import logging
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from app.core.database import get_db
from app.models.community_contributor import CommunityContributor, Contribution, ContributorVerification
from app.models.incident import Incident
from app.models.audit_log import AuditLog
from app.schemas.contributor import (
    ContributorCreate,
    ContributorResponse,
    ContributionCreate,
    ContributionResponse,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/contributors", tags=["Community Contributors"])

def generate_contributor_code(db: Session) -> str:
    """Generate sequential contributor code like RC-000001."""
    count = db.query(CommunityContributor).count() + 1
    return f"RC-{count:06d}"

@router.get("", response_model=List[ContributorResponse])
def list_or_search_contributors(
    query: Optional[str] = Query(None, description="Search by name, phone, or contributor code"),
    db: Session = Depends(get_db)
):
    """
    Search existing community contributors or list all.
    Enables admin to look up existing citizen heroes before recording a new rescue contribution.
    """
    q = db.query(CommunityContributor)
    if query:
        term = f"%{query.strip()}%"
        q = q.filter(
            (CommunityContributor.name.ilike(term)) |
            (CommunityContributor.contributor_code.ilike(term)) |
            (CommunityContributor.phone.ilike(term))
        )
    return q.order_by(CommunityContributor.total_contributions.desc()).all()

@router.post("", response_model=ContributorResponse, status_code=status.HTTP_201_CREATED)
def create_contributor(payload: ContributorCreate, db: Session = Depends(get_db)):
    """
    Create a new persistent Community Contributor record.
    If a contributor with the same phone already exists, returns the existing record.
    """
    if payload.phone:
        existing = db.query(CommunityContributor).filter(
            CommunityContributor.phone == payload.phone
        ).first()
        if existing:
            return existing

    code = generate_contributor_code(db)
    contributor = CommunityContributor(
        contributor_code=code,
        name=payload.name,
        phone=payload.phone,
        email=payload.email,
        verification_status=ContributorVerification.VERIFIED,
        total_contributions=0,
        total_incidents_helped=0,
    )
    db.add(contributor)
    db.commit()
    db.refresh(contributor)

    audit = AuditLog(
        action="COMMUNITY_CONTRIBUTOR_CREATED",
        entity_type="CommunityContributor",
        entity_id=contributor.id,
        details=f"Created community contributor {contributor.name} ({contributor.contributor_code})"
    )
    db.add(audit)
    db.commit()
    db.refresh(contributor)

    return contributor

@router.get("/{contributor_id}", response_model=ContributorResponse)
def get_contributor(contributor_id: str, db: Session = Depends(get_db)):
    contributor = db.query(CommunityContributor).filter(
        (CommunityContributor.id == contributor_id) | 
        (CommunityContributor.contributor_code == contributor_id)
    ).first()
    if not contributor:
        raise HTTPException(status_code=404, detail="Community contributor not found")
    return contributor

@router.post("/contributions", response_model=ContributionResponse, status_code=status.HTTP_201_CREATED)
def record_contribution(payload: ContributionCreate, db: Session = Depends(get_db)):
    """
    Record an independent rescue assistance contribution linked to a Contributor and Incident.
    Cumulative metrics (total_contributions, total_incidents_helped) are automatically updated.
    """
    incident = db.query(Incident).filter(
        (Incident.id == payload.incident_id) | (Incident.public_incident_id == payload.incident_id)
    ).first()
    if not incident:
        raise HTTPException(status_code=404, detail="Incident not found")

    # Resolve or create contributor
    contributor = None
    if payload.contributor_id:
        contributor = db.query(CommunityContributor).filter(
            (CommunityContributor.id == payload.contributor_id) |
            (CommunityContributor.contributor_code == payload.contributor_id)
        ).first()

    if not contributor and payload.contributor_phone:
        contributor = db.query(CommunityContributor).filter(
            CommunityContributor.phone == payload.contributor_phone
        ).first()

    if not contributor and payload.contributor_name:
        code = generate_contributor_code(db)
        contributor = CommunityContributor(
            contributor_code=code,
            name=payload.contributor_name,
            phone=payload.contributor_phone,
            verification_status=ContributorVerification.VERIFIED,
            total_contributions=0,
            total_incidents_helped=0,
        )
        db.add(contributor)
        db.commit()
        db.refresh(contributor)

    if not contributor:
        raise HTTPException(
            status_code=400,
            detail="Valid contributor_id or contributor_name is required to record a contribution"
        )

    # Check if contributor already helped in this incident
    existing_for_incident = db.query(Contribution).filter(
        Contribution.contributor_id == contributor.id,
        Contribution.incident_id == incident.id
    ).first()

    new_contribution = Contribution(
        contributor_id=contributor.id,
        incident_id=incident.id,
        contribution_type=payload.contribution_type,
        description=payload.description,
        people_assisted=payload.people_assisted or 0,
        points_awarded=payload.points_awarded or 10,
    )
    db.add(new_contribution)

    # Increment cumulative counters
    contributor.total_contributions += 1
    if not existing_for_incident:
        contributor.total_incidents_helped += 1
    contributor.updated_at = datetime.utcnow()

    audit = AuditLog(
        action="COMMUNITY_CONTRIBUTION_RECORDED",
        entity_type="Contribution",
        entity_id=new_contribution.id,
        details=f"Recorded contribution by {contributor.name} ({contributor.contributor_code}) for incident {incident.public_incident_id}"
    )
    db.add(audit)
    db.commit()
    db.refresh(new_contribution)

    return new_contribution

@router.get("/{contributor_id}/contributions", response_model=List[ContributionResponse])
def get_contributor_history(contributor_id: str, db: Session = Depends(get_db)):
    """
    Retrieve full historical log of rescue contributions for a contributor.
    """
    contributor = db.query(CommunityContributor).filter(
        (CommunityContributor.id == contributor_id) |
        (CommunityContributor.contributor_code == contributor_id)
    ).first()
    if not contributor:
        raise HTTPException(status_code=404, detail="Community contributor not found")
    
    return contributor.contributions
