import { apiFetch } from './client';

export interface CreateAssignmentPayload {
  incident_id: string;
  agency_id?: string;
  responder_id?: string;
  volunteer_id?: string;
  assignment_type: 'PROFESSIONAL' | 'VOLUNTEER';
  role?: string;
}

export interface BackendAssignment {
  id: string;
  incident_id: string;
  agency_id?: string;
  responder_id?: string;
  volunteer_id?: string;
  assignment_type: string;
  match_score: number;
  distance_km: number;
  estimated_arrival_minutes: number;
  status: string;
  assigned_at: string;
}

export async function createBackendAssignment(payload: CreateAssignmentPayload): Promise<BackendAssignment> {
  return apiFetch<BackendAssignment>('/assignments', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateBackendAssignmentStatus(id: string, status: string): Promise<BackendAssignment> {
  return apiFetch<BackendAssignment>(`/assignments/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}
