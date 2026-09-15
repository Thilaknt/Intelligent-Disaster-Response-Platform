import logging
from app.services.ai.schemas import IncidentAnalysis, IncidentTypeEnum, SeverityEnum, EvidenceItem

logger = logging.getLogger(__name__)

def validate_and_normalize_analysis(data: dict) -> IncidentAnalysis:
    try:
        inc_type_raw = str(data.get("incident_type", "UNKNOWN")).upper().replace(" ", "_")
        try:
            inc_type = IncidentTypeEnum(inc_type_raw)
        except ValueError:
            inc_type = IncidentTypeEnum.UNKNOWN

        sev_raw = str(data.get("severity", "UNKNOWN")).upper().replace(" ", "_")
        if "CRITICAL" in sev_raw or "P1" in sev_raw:
            sev = SeverityEnum.P1_CRITICAL
        elif "HIGH" in sev_raw or "P2" in sev_raw:
            sev = SeverityEnum.P2_HIGH
        elif "MODERATE" in sev_raw or "P3" in sev_raw:
            sev = SeverityEnum.P3_MODERATE
        elif "LOW" in sev_raw or "P4" in sev_raw:
            sev = SeverityEnum.P4_LOW
        else:
            sev = SeverityEnum.UNKNOWN

        people = data.get("people_affected")
        if people is not None:
            try:
                people = max(0, int(people))
            except (ValueError, TypeError):
                people = None

        hazards = [str(h) for h in data.get("hazards", []) if isinstance(h, str)]
        resources = [str(r) for r in data.get("required_resources", []) if isinstance(r, str)]

        evidence_list = []
        for item in data.get("evidence", []):
            if isinstance(item, dict) and "source" in item and "observation" in item:
                evidence_list.append(EvidenceItem(source=str(item["source"]), observation=str(item["observation"])))

        return IncidentAnalysis(
            incident_type=inc_type,
            severity=sev,
            severity_confidence=data.get("severity_confidence", 0.85),
            summary=str(data.get("summary", "Incident report under operational review.")),
            people_affected=people,
            hazards=hazards or ["UNKNOWN"],
            required_resources=resources or ["RESCUE_TEAM"],
            evidence=evidence_list,
            uncertainties=[str(u) for u in data.get("uncertainties", [])],
            recommended_actions=[str(a) for a in data.get("recommended_actions", [])],
        )
    except Exception as e:
        logger.error(f"Error during AI analysis validation: {e}")
        return create_fallback_analysis("Report logged into operational queue for manual review.")

def create_fallback_analysis(reason: str) -> IncidentAnalysis:
    return IncidentAnalysis(
        incident_type=IncidentTypeEnum.UNKNOWN,
        severity=SeverityEnum.UNKNOWN,
        severity_confidence=0.0,
        summary=reason,
        people_affected=None,
        hazards=["UNKNOWN"],
        required_resources=["RESCUE_TEAM"],
        evidence=[],
        uncertainties=["AI analysis unavailable; manual operational triage required."],
        recommended_actions=["Prioritize manual responder assessment."],
    )
