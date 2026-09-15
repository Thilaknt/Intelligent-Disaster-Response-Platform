const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export type ReliefType =
  | 'FOOD'
  | 'WATER'
  | 'MEDICAL'
  | 'SHELTER'
  | 'CLOTHING'
  | 'BLANKETS'
  | 'HYGIENE'
  | 'POWER'
  | 'COMMUNICATION'
  | 'TRANSPORT'
  | 'OTHER';

export type ReliefPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ReliefStatus =
  | 'REQUESTED'
  | 'APPROVED'
  | 'ALLOCATED'
  | 'IN_DISTRIBUTION'
  | 'DISTRIBUTED'
  | 'FULFILLED'
  | 'REJECTED'
  | 'CANCELLED';

export interface ReliefRequest {
  id: string;
  incident_id?: string;
  damage_assessment_id?: string;
  requester_id: string;
  requesting_agency_id?: string;
  shelter_id?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  relief_type: ReliefType;
  item_name: string;
  quantity_requested: number;
  quantity_allocated: number;
  quantity_distributed: number;
  unit: string;
  priority: ReliefPriority;
  status: ReliefStatus;
  notes?: string;
  requested_at: string;
  allocated_at?: string;
  distributed_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreateReliefRequestPayload {
  incident_id?: string;
  damage_assessment_id?: string;
  requester_id?: string;
  requesting_agency_id?: string;
  shelter_id?: string;
  location?: string;
  latitude?: number;
  longitude?: number;
  relief_type: ReliefType;
  item_name: string;
  quantity_requested: number;
  unit?: string;
  priority?: ReliefPriority;
  notes?: string;
}

export interface AllocateReliefPayload {
  quantity_allocated: number;
  resource_id?: string;
  notes?: string;
}

export interface DistributeReliefPayload {
  quantity_distributed: number;
  notes?: string;
}

export async function fetchReliefRequests(incidentId?: string, shelterId?: string): Promise<ReliefRequest[]> {
  const query = new URLSearchParams();
  if (incidentId) query.append('incident_id', incidentId);
  if (shelterId) query.append('shelter_id', shelterId);
  const queryString = query.toString() ? `?${query.toString()}` : '';

  const res = await fetch(`${API_BASE}/relief/requests${queryString}`);
  if (!res.ok) throw new Error(`Failed to fetch relief requests: ${res.statusText}`);
  return res.json();
}

export async function fetchReliefRequestById(id: string): Promise<ReliefRequest> {
  const res = await fetch(`${API_BASE}/relief/requests/${id}`);
  if (!res.ok) throw new Error(`Failed to fetch relief request: ${res.statusText}`);
  return res.json();
}

export async function createReliefRequest(payload: CreateReliefRequestPayload): Promise<ReliefRequest> {
  const res = await fetch(`${API_BASE}/relief/requests`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to create relief request');
  }
  return res.json();
}

export async function approveReliefRequest(id: string): Promise<ReliefRequest> {
  const res = await fetch(`${API_BASE}/relief/requests/${id}/approve`, {
    method: 'POST'
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to approve relief request');
  }
  return res.json();
}

export async function allocateReliefRequest(id: string, payload: AllocateReliefPayload): Promise<ReliefRequest> {
  const res = await fetch(`${API_BASE}/relief/requests/${id}/allocate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to allocate relief request');
  }
  return res.json();
}

export async function distributeReliefRequest(id: string, payload: DistributeReliefPayload): Promise<ReliefRequest> {
  const res = await fetch(`${API_BASE}/relief/requests/${id}/distribute`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to distribute relief request');
  }
  return res.json();
}
