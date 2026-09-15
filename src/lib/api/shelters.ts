const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export interface PrePositionedResource {
  id: string;
  shelter_id?: string;
  risk_zone_id?: string;
  agency_id?: string;
  resource_name: string;
  resource_category: string;
  quantity: number;
  unit: string;
  status: 'PRE_POSITIONED' | 'IN_TRANSIT' | 'DEPLOYED' | 'MAINTENANCE';
  latitude: number;
  longitude: number;
  notes?: string;
  created_at: string;
  updated_at: string;
  shelter_name?: string;
}

export interface EvacuationShelter {
  id: string;
  name: string;
  shelter_type: string;
  capacity: number;
  current_occupancy: number;
  latitude: number;
  longitude: number;
  address?: string;
  status: 'OPERATIONAL' | 'STANDBY' | 'FULL' | 'CLOSED';
  contact_phone?: string;
  facilities?: string;
  created_at: string;
  updated_at: string;
  resources: PrePositionedResource[];
}

export async function getShelters(statusFilter?: string): Promise<EvacuationShelter[]> {
  const url = statusFilter ? `${API_BASE}/shelters?status_filter=${statusFilter}` : `${API_BASE}/shelters`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch evacuation shelters');
  return res.json();
}

export async function createShelter(data: Partial<EvacuationShelter>, role: string = 'ADMIN'): Promise<EvacuationShelter> {
  const res = await fetch(`${API_BASE}/shelters`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create shelter');
  }
  return res.json();
}

export async function updateShelter(id: string, data: Partial<EvacuationShelter>, role: string = 'ADMIN'): Promise<EvacuationShelter> {
  const res = await fetch(`${API_BASE}/shelters/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to update shelter');
  }
  return res.json();
}

export async function deleteShelter(id: string, role: string = 'ADMIN'): Promise<void> {
  const res = await fetch(`${API_BASE}/shelters/${id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': role },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to delete shelter');
  }
}

// Pre-Positioned Resources API
export async function getPrePositionedResources(category?: string): Promise<PrePositionedResource[]> {
  const url = category ? `${API_BASE}/prepositioned-resources?category=${category}` : `${API_BASE}/prepositioned-resources`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch pre-positioned resources');
  return res.json();
}

export async function createPrePositionedResource(data: Partial<PrePositionedResource>, role: string = 'ADMIN'): Promise<PrePositionedResource> {
  const res = await fetch(`${API_BASE}/prepositioned-resources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create pre-positioned resource');
  }
  return res.json();
}

export async function updatePrePositionedResource(id: string, data: Partial<PrePositionedResource>, role: string = 'ADMIN'): Promise<PrePositionedResource> {
  const res = await fetch(`${API_BASE}/prepositioned-resources/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to update pre-positioned resource');
  }
  return res.json();
}
