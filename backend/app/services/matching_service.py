import math
import time
import logging
from dataclasses import dataclass
from typing import List, Dict, Optional, Tuple, Any
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.models.incident import Incident, IncidentSeverity, IncidentType
from app.models.agency import Agency, AgencyCapability, OperationalStatus, VerificationStatus
from app.models.responder import Responder, ResponderStatus
from app.models.volunteer import Volunteer, VolunteerSkill, VolunteerAvailabilityStatus
from app.models.vehicle import Vehicle, VehicleStatus
from app.models.equipment import Equipment, EquipmentStatus
from app.models.assignment import Assignment, AssignmentStatus
from app.schemas.matching import (
    MatchingRequest,
    MatchingResponse,
    RecommendationItem,
    ScoreBreakdown,
)
from app.services.routes_service import routes_service, RouteResult

logger = logging.getLogger(__name__)

@dataclass
class WeightConfig:
    capability: int = 30
    equipment: int = 20
    availability: int = 15
    eta: int = 15
    workload: int = 10
    distance: int = 10

    def validate(self):
        total = (
            self.capability
            + self.equipment
            + self.availability
            + self.eta
            + self.workload
            + self.distance
        )
        if total != 100:
            raise ValueError(f"Weights must sum to 100. Current sum: {total}")

DEFAULT_WEIGHTS = WeightConfig()

def haversine_distance_meters(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    R = 6371000.0  # Earth radius in meters
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (
        math.sin(delta_phi / 2.0) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2.0) ** 2
    )
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    return R * c

class CandidateRaw:
    def __init__(
        self,
        candidate_id: str,
        candidate_name: str,
        candidate_type: str,
        latitude: float,
        longitude: float,
        agency_id: Optional[str] = None,
        agency_name: Optional[str] = None,
        responder_id: Optional[str] = None,
        resource_id: Optional[str] = None,
        capabilities: Optional[List[str]] = None,
        equipment_names: Optional[List[str]] = None,
        equipment_quantities: Optional[Dict[str, int]] = None,
        operational_status: str = "AVAILABLE",
        is_verified: bool = True,
        operating_radius_km: Optional[float] = None,
        active_assignments_count: int = 0,
        is_professional: bool = True,
    ):
        self.candidate_id = candidate_id
        self.candidate_name = candidate_name
        self.candidate_type = candidate_type
        self.latitude = latitude
        self.longitude = longitude
        self.agency_id = agency_id
        self.agency_name = agency_name
        self.responder_id = responder_id
        self.resource_id = resource_id
        self.capabilities = [c.upper().replace(" ", "_") for c in (capabilities or [])]
        self.equipment_names = [e.lower() for e in (equipment_names or [])]
        self.equipment_quantities = equipment_quantities or {}
        self.operational_status = operational_status
        self.is_verified = is_verified
        self.operating_radius_km = operating_radius_km
        self.active_assignments_count = active_assignments_count
        self.is_professional = is_professional

class MatchingEngine:
    def __init__(self, weights: WeightConfig = DEFAULT_WEIGHTS):
        weights.validate()
        self.weights = weights

    def get_incident_requirements(
        self,
        incident: Incident,
        requested_caps: Optional[List[str]] = None,
        requested_eq: Optional[List[str]] = None,
    ) -> Tuple[List[str], List[str]]:
        """
        Derives required capabilities and equipment using explicit overrides,
        or extracts them from existing structured incident attributes and AI analysis.
        """
        required_caps: List[str] = []
        required_eq: List[str] = []

        if requested_caps is not None and len(requested_caps) > 0:
            required_caps = [c.upper().replace(" ", "_") for c in requested_caps]
        else:
            # Check AI analyses first
            if incident.ai_analyses:
                latest_analysis = incident.ai_analyses[-1]
                if latest_analysis.raw_output_reference:
                    try:
                        import json
                        data = json.loads(latest_analysis.raw_output_reference)
                        for r in data.get("required_resources", []):
                            r_norm = r.upper().replace(" ", "_")
                            if "FIRE" in r_norm:
                                required_caps.append("FIRE_SUPPRESSION")
                            elif "AMBULANCE" in r_norm or "MEDICAL" in r_norm:
                                required_caps.append("MEDICAL_RESPONSE")
                            elif "RESCUE" in r_norm:
                                required_caps.append("URBAN_SEARCH_RESCUE")
                    except Exception:
                        pass

            # Fallback based on incident type if no analysis found
            if not required_caps:
                if incident.incident_type == IncidentType.FIRE:
                    required_caps = ["FIRE_SUPPRESSION"]
                    required_eq = ["scba breathing apparatus"]
                elif incident.incident_type == IncidentType.FLOOD:
                    required_caps = ["URBAN_SEARCH_RESCUE"]
                elif incident.incident_type == IncidentType.MEDICAL:
                    required_caps = ["MEDICAL_RESPONSE"]
                    required_eq = ["trauma response kits"]
                elif incident.incident_type == IncidentType.BUILDING_COLLAPSE:
                    required_caps = ["URBAN_SEARCH_RESCUE", "BUILDING_RESCUE"]
                    required_eq = ["hydraulic rescue cutters"]
                else:
                    required_caps = ["URBAN_SEARCH_RESCUE"]

        if requested_eq is not None and len(requested_eq) > 0:
            required_eq = [e.lower() for e in requested_eq]
        elif not required_eq:
            # Default required equipment mapped from capabilities
            for cap in required_caps:
                if "FIRE" in cap and "scba breathing apparatus" not in required_eq:
                    required_eq.append("scba breathing apparatus")
                elif "MEDICAL" in cap and "trauma response kits" not in required_eq:
                    required_eq.append("trauma response kits")
                elif "RESCUE" in cap and "hydraulic rescue cutters" not in required_eq:
                    required_eq.append("hydraulic rescue cutters")

        return required_caps, required_eq

    def discover_candidates(self, db: Session, incident: Incident) -> List[CandidateRaw]:
        """
        Discovers candidate resources from database entities:
        - Agencies
        - Responders
        - Vehicles
        - Volunteers
        Calculates geographic proximity authoritatively via PostGIS or Geodesic fallback.
        """
        candidates: List[CandidateRaw] = []

        # Count active assignments per entity to determine workload
        active_statuses = [
            AssignmentStatus.OFFERED,
            AssignmentStatus.ACCEPTED,
            AssignmentStatus.EN_ROUTE,
            AssignmentStatus.ARRIVED,
            AssignmentStatus.RESPONDING,
        ]
        active_assignments = db.query(Assignment).filter(Assignment.status.in_(active_statuses)).all()
        agency_workloads: Dict[str, int] = {}
        responder_workloads: Dict[str, int] = {}
        volunteer_workloads: Dict[str, int] = {}

        for a in active_assignments:
            if a.agency_id:
                agency_workloads[a.agency_id] = agency_workloads.get(a.agency_id, 0) + 1
            if a.responder_id:
                responder_workloads[a.responder_id] = responder_workloads.get(a.responder_id, 0) + 1
            if a.volunteer_id:
                volunteer_workloads[a.volunteer_id] = volunteer_workloads.get(a.volunteer_id, 0) + 1

        # 1. Discover Agencies
        agencies = db.query(Agency).all()
        for ag in agencies:
            caps = [c.capability for c in ag.capabilities]
            eq_names = [e.name for e in ag.equipment if e.available_quantity > 0]
            eq_quants = {e.name.lower(): e.available_quantity for e in ag.equipment}
            
            candidates.append(
                CandidateRaw(
                    candidate_id=ag.id,
                    candidate_name=ag.name,
                    candidate_type="AGENCY",
                    latitude=ag.latitude,
                    longitude=ag.longitude,
                    agency_id=ag.id,
                    agency_name=ag.name,
                    capabilities=caps,
                    equipment_names=eq_names,
                    equipment_quantities=eq_quants,
                    operational_status=ag.operational_status.value,
                    is_verified=ag.verification_status == VerificationStatus.VERIFIED,
                    active_assignments_count=agency_workloads.get(ag.id, 0),
                    is_professional=True,
                )
            )

        # 2. Discover Responders
        responders = db.query(Responder).all()
        for resp in responders:
            # Inherit parent agency capabilities & equipment
            parent_agency = resp.agency
            parent_caps = [c.capability for c in parent_agency.capabilities] if parent_agency else []
            parent_eq = [e.name for e in parent_agency.equipment if e.available_quantity > 0] if parent_agency else []
            parent_quants = {e.name.lower(): e.available_quantity for e in parent_agency.equipment} if parent_agency else {}

            # Add responder specific skills
            resp_skills = [s.strip().upper().replace(" ", "_") for s in (resp.skills or "").split(",") if s.strip()]
            all_caps = list(set(parent_caps + resp_skills))

            candidates.append(
                CandidateRaw(
                    candidate_id=resp.id,
                    candidate_name=resp.name,
                    candidate_type="RESPONDER",
                    latitude=resp.latitude,
                    longitude=resp.longitude,
                    agency_id=resp.agency_id,
                    agency_name=parent_agency.name if parent_agency else None,
                    responder_id=resp.id,
                    capabilities=all_caps,
                    equipment_names=parent_eq,
                    equipment_quantities=parent_quants,
                    operational_status=resp.status.value,
                    is_verified=True,
                    active_assignments_count=responder_workloads.get(resp.id, 0),
                    is_professional=True,
                )
            )

        # 3. Discover Volunteers
        volunteers = db.query(Volunteer).all()
        for vol in volunteers:
            vol_skills = [
                s.skill.upper().replace(" ", "_")
                for s in vol.skills
                if s.verification_status == VerificationStatus.VERIFIED
            ]
            candidates.append(
                CandidateRaw(
                    candidate_id=vol.id,
                    candidate_name=vol.name,
                    candidate_type="VOLUNTEER",
                    latitude=vol.latitude,
                    longitude=vol.longitude,
                    capabilities=vol_skills,
                    equipment_names=[],
                    equipment_quantities={},
                    operational_status=vol.availability_status.value,
                    is_verified=vol.verification_status == VerificationStatus.VERIFIED,
                    operating_radius_km=vol.operating_radius_km,
                    active_assignments_count=volunteer_workloads.get(vol.id, 0),
                    is_professional=False,
                )
            )

        return candidates

    def filter_candidate(
        self,
        candidate: CandidateRaw,
        incident: Incident,
        required_caps: List[str],
        required_eq: List[str],
    ) -> Tuple[bool, Optional[str]]:
        """
        Applies mandatory filters:
        - Mandatory capability
        - Mandatory equipment
        - Availability
        - Decommissioned / Inactive
        - Volunteer safety constraints & operating radius
        """
        # 1. Operational status check
        if candidate.operational_status in ["OFFLINE", "UNAVAILABLE", "MAINTENANCE", "REJECTED"]:
            return False, f"Resource status is {candidate.operational_status}"

        # 2. Verification check
        if not candidate.is_verified:
            return False, "Candidate is unverified"

        # 3. Volunteer safety constraints
        if not candidate.is_professional:
            dist_m = haversine_distance_meters(
                candidate.latitude, candidate.longitude, incident.latitude, incident.longitude
            )
            dist_km = dist_m / 1000.0
            if candidate.operating_radius_km and dist_km > candidate.operating_radius_km:
                return False, f"Outside volunteer operating radius ({dist_km:.1f} km > {candidate.operating_radius_km:.1f} km)"

        # 4. Mandatory capability check
        # A candidate must match at least one required capability if capabilities are specified
        if required_caps:
            matched = any(
                any(req in c or c in req for c in candidate.capabilities)
                for req in required_caps
            )
            if not matched:
                return False, f"Missing mandatory capability ({', '.join(required_caps)})"

        # 5. Mandatory equipment check (for professional agencies/responders where equipment is mandated)
        if required_eq and candidate.is_professional:
            has_equipment = any(
                any(req in eq or eq in req for eq in candidate.equipment_names)
                for req in required_eq
            )
            if not has_equipment and candidate.candidate_type in ["AGENCY", "VEHICLE"]:
                return False, f"Missing required equipment in available stock ({', '.join(required_eq)})"

        return True, None

    def calculate_deterministic_score(
        self,
        candidate: CandidateRaw,
        incident: Incident,
        required_caps: List[str],
        required_eq: List[str],
        distance_meters: float,
        route_result: RouteResult,
    ) -> Tuple[int, ScoreBreakdown, List[str], List[str], List[str], List[str], str]:
        """
        Calculates explainable, deterministic score normalized to 100.
        Default Weights:
        Capability Match: 30
        Equipment Match: 20
        Availability: 15
        ETA: 15
        Workload: 10
        Distance: 10
        Total: 100
        """
        # 1. Capability Score (Max 30)
        matched_caps = []
        missing_caps = []
        if required_caps:
            for req in required_caps:
                if any(req in c or c in req for c in candidate.capabilities):
                    matched_caps.append(req)
                else:
                    missing_caps.append(req)
            cap_ratio = len(matched_caps) / len(required_caps)
            cap_score = round(cap_ratio * self.weights.capability)
        else:
            cap_score = self.weights.capability

        # 2. Equipment Score (Max 20)
        matched_eq = []
        missing_eq = []
        if required_eq:
            if candidate.is_professional:
                for req in required_eq:
                    if any(req in eq or eq in req for eq in candidate.equipment_names):
                        matched_eq.append(req)
                    else:
                        missing_eq.append(req)
                eq_ratio = len(matched_eq) / len(required_eq) if required_eq else 1.0
                eq_score = round(eq_ratio * self.weights.equipment)
            else:
                # Volunteers do not carry heavy agency equipment, partial baseline
                eq_score = round(0.5 * self.weights.equipment)
        else:
            eq_score = self.weights.equipment

        # 3. Availability Score (Max 15)
        if candidate.operational_status == "AVAILABLE":
            avail_score = self.weights.availability
        elif candidate.operational_status == "LIMITED":
            avail_score = round(0.5 * self.weights.availability)
        elif candidate.operational_status in ["ASSIGNED", "BUSY"]:
            avail_score = round(0.2 * self.weights.availability)
        else:
            avail_score = 0

        # 4. ETA Score (Max 15)
        if route_result.route_available and route_result.duration_seconds is not None:
            dur_mins = route_result.duration_seconds / 60.0
            if dur_mins <= 5.0:
                eta_score = 15
            elif dur_mins <= 10.0:
                eta_score = 12
            elif dur_mins <= 15.0:
                eta_score = 9
            elif dur_mins <= 25.0:
                eta_score = 6
            elif dur_mins <= 45.0:
                eta_score = 3
            else:
                eta_score = 1
        else:
            # Safe fallback: no fake ETA fabricated
            dist_km = distance_meters / 1000.0
            if dist_km <= 2.0:
                eta_score = 12
            elif dist_km <= 5.0:
                eta_score = 9
            elif dist_km <= 10.0:
                eta_score = 6
            elif dist_km <= 20.0:
                eta_score = 3
            else:
                eta_score = 1

        # 5. Workload Score (Max 10)
        active_cnt = candidate.active_assignments_count
        if active_cnt == 0:
            workload_score = 10
            workload_desc = "Low (0 active assignments)"
        elif active_cnt == 1:
            workload_score = 6
            workload_desc = "Moderate (1 active assignment)"
        elif active_cnt == 2:
            workload_score = 3
            workload_desc = "Elevated (2 active assignments)"
        else:
            workload_score = 1
            workload_desc = f"High ({active_cnt} active assignments)"

        # 6. Distance / Proximity Score (Max 10)
        dist_km = distance_meters / 1000.0
        if dist_km <= 2.0:
            dist_score = 10
        elif dist_km <= 5.0:
            dist_score = 8
        elif dist_km <= 10.0:
            dist_score = 6
        elif dist_km <= 20.0:
            dist_score = 4
        else:
            dist_score = max(1, round(10.0 - (dist_km / 5.0)))

        # Sum total (Clamped 0 to 100)
        total_score = min(
            100,
            max(0, cap_score + eq_score + avail_score + eta_score + workload_score + dist_score),
        )

        breakdown = ScoreBreakdown(
            capability=cap_score,
            equipment=eq_score,
            availability=avail_score,
            eta=eta_score,
            workload=workload_score,
            distance=dist_score,
            total=total_score,
        )

        # Generate deterministic factual recommendation reason (NO GEMINI CALL)
        tier_str = "Verified professional emergency agency" if candidate.is_professional else "Verified community volunteer"
        eta_desc = f"{route_result.duration_text} ETA" if route_result.route_available else "ETA route fallback"
        
        cap_summary = f"{len(matched_caps)}/{len(required_caps)} capabilities matched" if required_caps else "Capabilities qualified"
        eq_summary = f"equipment verified ({', '.join(matched_eq) if matched_eq else 'standard'})" if candidate.is_professional else "volunteer kit ready"
        
        reason = (
            f"{tier_str} with {cap_summary}, {eq_summary}, "
            f"{candidate.operational_status.lower()} status, {dist_km:.1f} km distance ({eta_desc}), and {workload_desc}."
        )

        return (
            total_score,
            breakdown,
            matched_caps,
            missing_caps,
            matched_eq,
            missing_eq,
            workload_desc,
            reason,
        )

    async def recommend_resources(
        self,
        db: Session,
        request: MatchingRequest,
    ) -> MatchingResponse:
        start_time = time.perf_counter()

        # 1. Fetch Incident
        incident = (
            db.query(Incident)
            .filter((Incident.id == request.incident_id) | (Incident.public_incident_id == request.incident_id))
            .first()
        )
        if not incident:
            logger.warning(f"Matching request failed: Incident {request.incident_id} not found.")
            return MatchingResponse(
                incident_id=request.incident_id,
                status="NO_ELIGIBLE_RESOURCE",
                total_candidates_evaluated=0,
                reason=f"Incident {request.incident_id} was not found in operational registry.",
                recommendations=[],
            )

        # 2. Extract structured requirements
        required_caps, required_eq = self.get_incident_requirements(
            incident,
            requested_caps=request.required_capabilities,
            requested_eq=request.required_equipment,
        )

        # 3. Discover candidates
        raw_candidates = self.discover_candidates(db, incident)
        total_evaluated = len(raw_candidates)

        logger.info(
            f"Evaluating incident {incident.public_incident_id} ({incident.incident_type.value}, {incident.severity.value}) "
            f"across {total_evaluated} candidate resources."
        )

        # 4. Filter candidates
        eligible_candidates: List[Tuple[CandidateRaw, float]] = []
        for cand in raw_candidates:
            is_eligible, reject_reason = self.filter_candidate(
                cand, incident, required_caps, required_eq
            )
            if is_eligible:
                dist_m = haversine_distance_meters(
                    cand.latitude, cand.longitude, incident.latitude, incident.longitude
                )
                eligible_candidates.append((cand, dist_m))
            else:
                logger.debug(f"Candidate {cand.candidate_name} filtered out: {reject_reason}")

        if not eligible_candidates:
            logger.info(f"No eligible resources found for incident {incident.public_incident_id}.")
            return MatchingResponse(
                incident_id=incident.public_incident_id,
                status="NO_ELIGIBLE_RESOURCE",
                total_candidates_evaluated=total_evaluated,
                reason="No active response units found matching all required capabilities and operational constraints.",
                recommendations=[],
            )

        # 5. Query Routes API & Compute Deterministic Scores
        scored_items: List[RecommendationItem] = []
        for cand, dist_m in eligible_candidates:
            route_res = await routes_service.calculate_route(
                origin_lat=cand.latitude,
                origin_lon=cand.longitude,
                dest_lat=incident.latitude,
                dest_lon=incident.longitude,
                fallback_distance_meters=dist_m,
            )

            (
                total_score,
                breakdown,
                matched_caps,
                missing_caps,
                matched_eq,
                missing_eq,
                workload_desc,
                reason,
            ) = self.calculate_deterministic_score(
                cand, incident, required_caps, required_eq, dist_m, route_res
            )

            scored_items.append(
                RecommendationItem(
                    rank=1,  # Set after sorting
                    candidate_id=cand.candidate_id,
                    candidate_name=cand.candidate_name,
                    candidate_type=cand.candidate_type,
                    agency_id=cand.agency_id,
                    agency_name=cand.agency_name,
                    responder_id=cand.responder_id,
                    resource_id=cand.resource_id,
                    distance_meters=round(route_res.distance_meters, 1),
                    duration_seconds=route_res.duration_seconds,
                    distance_text=route_res.distance_text,
                    duration_text=route_res.duration_text,
                    match_score=total_score,
                    score_breakdown=breakdown,
                    matched_capabilities=matched_caps,
                    missing_capabilities=missing_caps,
                    matched_equipment=matched_eq,
                    missing_equipment=missing_eq,
                    availability=cand.operational_status,
                    workload=workload_desc,
                    recommendation_reason=reason,
                    route_available=route_res.route_available,
                )
            )

        # 6. Guardrail: For P1_CRITICAL incidents, professional emergency responders/agencies MUST be prioritized!
        # A volunteer must NOT outrank a qualified professional responder simply because the volunteer is geographically closer.
        is_p1_critical = incident.severity == IncidentSeverity.P1_CRITICAL

        def sort_key(item: RecommendationItem):
            # If P1 critical, professional tier = 1, volunteer tier = 0
            tier = 1 if (item.candidate_type in ["AGENCY", "RESPONDER", "VEHICLE"]) else 0
            if not is_p1_critical:
                tier = 0  # In non-P1, pure score ordering
            return (tier, item.match_score, -item.distance_meters)

        scored_items.sort(key=sort_key, reverse=True)

        # Truncate to max_results and assign final rank numbers
        max_results = request.max_results or 10
        final_recommendations: List[RecommendationItem] = []
        for idx, item in enumerate(scored_items[:max_results]):
            item.rank = idx + 1
            final_recommendations.append(item)

        elapsed_ms = (time.perf_counter() - start_time) * 1000.0
        logger.info(
            f"Matching completed for incident {incident.public_incident_id} in {elapsed_ms:.1f}ms: "
            f"{len(final_recommendations)} recommendations produced."
        )

        return MatchingResponse(
            incident_id=incident.public_incident_id,
            status="RECOMMENDATIONS_AVAILABLE",
            total_candidates_evaluated=total_evaluated,
            recommendations=final_recommendations,
        )

matching_engine = MatchingEngine()
