const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export type AssessmentStatus = 'DRAFT' | 'IN_REVIEW' | 'VERIFIED' | 'CLOSED';
export type DamageLevel = 'LOW' | 'MODERATE' | 'HIGH' | 'SEVERE' | 'CATASTROPHIC';

export interface DamageAssessment {
  id: string;
  incident_id: string;
  assessed_by?: string;
  assessment_status: AssessmentStatus;
  people_affected: number;
  people_evacuated: number;
  people_injured: number;
  fatalities: number;
  buildings_damaged: number;
  roads_damaged: number;
  vehicles_damaged: number;
  infrastructure_damaged: number;
  estimated_damage_level: DamageLevel;
  summary?: string;
  is_ai_assisted: boolean;
  ai_findings?: string;
  ai_confidence?: string;
  is_human_verified: boolean;
  verified_by?: string;
  verified_at?: string;
  disclaimer: string;
  created_at: string;
  updated_at: string;
}

export interface CreateDamageAssessmentPayload {
  assessed_by?: string;
  assessment_status?: AssessmentStatus;
  people_affected?: number;
  people_evacuated?: number;
  people_injured?: number;
  fatalities?: number;
  buildings_damaged?: number;
  roads_damaged?: number;
  vehicles_damaged?: number;
  infrastructure_damaged?: number;
  estimated_damage_level?: DamageLevel;
  summary?: string;
  is_ai_assisted?: boolean;
  ai_findings?: string;
  ai_confidence?: string;
}

export interface UpdateDamageAssessmentPayload {
  assessment_status?: AssessmentStatus;
  people_affected?: number;
  people_evacuated?: number;
  people_injured?: number;
  fatalities?: number;
  buildings_damaged?: number;
  roads_damaged?: number;
  vehicles_damaged?: number;
  infrastructure_damaged?: number;
  estimated_damage_level?: DamageLevel;
  summary?: string;
  ai_findings?: string;
  ai_confidence?: string;
}

export async function fetchIncidentDamage(incidentId: string): Promise<DamageAssessment | null> {
  const res = await fetch(`${API_BASE}/incidents/${incidentId}/damage`);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Failed to fetch damage assessment: ${res.statusText}`);
  return res.json();
}

export async function createIncidentDamage(incidentId: string, payload: CreateDamageAssessmentPayload): Promise<DamageAssessment> {
  const res = await fetch(`${API_BASE}/incidents/${incidentId}/damage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to create damage assessment');
  }
  return res.json();
}

export async function updateDamageAssessment(id: string, payload: UpdateDamageAssessmentPayload): Promise<DamageAssessment> {
  const res = await fetch(`${API_BASE}/damage-assessments/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to update damage assessment');
  }
  return res.json();
}

export async function verifyDamageAssessment(id: string, verifierName: string = 'Admin Operator'): Promise<DamageAssessment> {
  const res = await fetch(`${API_BASE}/damage-assessments/${id}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ verifier_name: verifierName })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to verify damage assessment');
  }
  return res.json();
}
