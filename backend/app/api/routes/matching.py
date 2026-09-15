import logging
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.schemas.matching import MatchingRequest, MatchingResponse
from app.services.matching_service import matching_engine
from app.models.audit_log import AuditLog

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/matching", tags=["Resource Matching Engine"])

@router.post(
    "/recommend",
    response_model=MatchingResponse,
    status_code=status.HTTP_200_OK,
    summary="Generate ranked resource & responder recommendations for an incident",
)
async def recommend_resources(
    payload: MatchingRequest,
    db: Session = Depends(get_db),
):
    """
    Step 8 Deterministic Resource & Responder Matching Engine.
    
    Evaluates verified agencies, professional responders, vehicles, and volunteers
    against incident capabilities and equipment requirements using a normalized 100-point
    explainable scoring formula:
    
    - Capability Match: 30 pts
    - Equipment Match: 20 pts
    - Availability: 15 pts
    - Google Routes ETA: 15 pts
    - Workload / Capacity: 10 pts
    - Distance / Proximity: 10 pts
    
    Human dispatchers retain final assignment control.
    """
    try:
        response = await matching_engine.recommend_resources(db=db, request=payload)

        # Audit log the recommendation request
        try:
            audit = AuditLog(
                action="MATCHING_RECOMMENDATIONS_GENERATED",
                entity_type="Incident",
                entity_id=payload.incident_id,
                details=(
                    f"Generated {len(response.recommendations)} recommendations "
                    f"with status {response.status} across {response.total_candidates_evaluated} candidates."
                ),
            )
            db.add(audit)
            db.commit()
        except Exception as audit_err:
            logger.warning(f"Audit log recording skipped for matching: {audit_err}")
            db.rollback()

        return response

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Unexpected error in resource matching engine: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="An unexpected error occurred while computing response recommendations.",
        )
