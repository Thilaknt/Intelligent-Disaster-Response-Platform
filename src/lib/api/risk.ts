const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export interface RiskZone {
  id: string;
  name: string;
  risk_type: 'FLOOD' | 'FIRE' | 'LANDSLIDE' | 'CYCLONE' | 'EARTHQUAKE' | 'INDUSTRIAL' | 'MULTI_HAZARD';
  severity: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  latitude: number;
  longitude: number;
  radius_km: number;
  geometry_geojson?: string;
  description?: string;
  active: boolean;
  source: string;
  created_at: string;
  updated_at: string;
}

export interface PreparednessChecklistItem {
  id: string;
  plan_id: string;
  task: string;
  description?: string;
  assigned_agency_id?: string;
  assigned_agency_name?: string;
  required_equipment?: string;
  required_personnel: number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  completed_at?: string;
  completed_by?: string;
}

export interface PreparednessPlan {
  id: string;
  title: string;
  description?: string;
  risk_type: string;
  risk_zone_id?: string;
  risk_zone_name?: string;
  target_area?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';
  responsible_agency_id?: string;
  responsible_agency_name?: string;
  created_by?: string;
  due_date?: string;
  created_at: string;
  updated_at: string;
  checklist_items: PreparednessChecklistItem[];
  total_items: number;
  completed_items: number;
  readiness_percentage: number;
}

export interface PreparednessOverviewMetrics {
  total_plans: number;
  active_plans: number;
  completed_plans: number;
  overall_readiness_pct: number;
  plans: PreparednessPlan[];
}

export interface Alert {
  id: string;
  title: string;
  message: string;
  alert_type: 'FLOOD_WARNING' | 'FIRE_WARNING' | 'LANDSLIDE_WARNING' | 'CYCLONE_WARNING' | 'EARTHQUAKE_WARNING' | 'GENERAL_EMERGENCY' | 'PREPAREDNESS_NOTICE';
  severity: 'INFO' | 'ADVISORY' | 'WARNING' | 'CRITICAL';
  target_scope: 'GLOBAL' | 'RISK_ZONE' | 'AREA';
  risk_zone_id?: string;
  risk_zone_name?: string;
  target_latitude?: number;
  target_longitude?: number;
  target_radius_km?: number;
  status: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED';
  created_by?: string;
  issued_at?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

// Risk Zone APIs
export async function getRiskZones(activeOnly?: boolean): Promise<RiskZone[]> {
  const url = activeOnly ? `${API_BASE}/risk-zones?active_only=true` : `${API_BASE}/risk-zones`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch risk zones');
  return res.json();
}

export async function checkSpatialRiskZones(lat: number, lng: number): Promise<RiskZone[]> {
  const res = await fetch(`${API_BASE}/risk-zones/spatial-check?latitude=${lat}&longitude=${lng}`);
  if (!res.ok) return [];
  return res.json();
}

export async function createRiskZone(data: Partial<RiskZone>, role: string = 'ADMIN'): Promise<RiskZone> {
  const res = await fetch(`${API_BASE}/risk-zones`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create risk zone');
  }
  return res.json();
}

export async function updateRiskZone(id: string, data: Partial<RiskZone>, role: string = 'ADMIN'): Promise<RiskZone> {
  const res = await fetch(`${API_BASE}/risk-zones/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to update risk zone');
  }
  return res.json();
}

export async function deleteRiskZone(id: string, role: string = 'ADMIN'): Promise<void> {
  const res = await fetch(`${API_BASE}/risk-zones/${id}`, {
    method: 'DELETE',
    headers: { 'x-user-role': role },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to delete risk zone');
  }
}

// Preparedness APIs
export async function getPreparednessPlans(): Promise<PreparednessOverviewMetrics> {
  const res = await fetch(`${API_BASE}/preparedness/plans`);
  if (!res.ok) throw new Error('Failed to fetch preparedness plans');
  return res.json();
}

export async function createPreparednessPlan(data: any, role: string = 'ADMIN'): Promise<PreparednessPlan> {
  const res = await fetch(`${API_BASE}/preparedness/plans`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create preparedness plan');
  }
  return res.json();
}

export async function updateChecklistItem(itemId: string, data: Partial<PreparednessChecklistItem>, role: string = 'ADMIN'): Promise<PreparednessChecklistItem> {
  const res = await fetch(`${API_BASE}/preparedness/checklist/${itemId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to update checklist item');
  }
  return res.json();
}

// Early Warning Alert APIs
export async function getAlerts(statusFilter?: string): Promise<Alert[]> {
  const url = statusFilter ? `${API_BASE}/alerts?status_filter=${statusFilter}` : `${API_BASE}/alerts`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch alerts');
  return res.json();
}

export async function createAlert(data: Partial<Alert>, role: string = 'ADMIN'): Promise<Alert> {
  const res = await fetch(`${API_BASE}/alerts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(data),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to create draft alert');
  }
  return res.json();
}

export async function publishAlert(id: string, role: string = 'ADMIN'): Promise<Alert> {
  const res = await fetch(`${API_BASE}/alerts/${id}/publish`, {
    method: 'POST',
    headers: { 'x-user-role': role },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to publish emergency alert');
  }
  return res.json();
}

export async function cancelAlert(id: string, role: string = 'ADMIN'): Promise<Alert> {
  const res = await fetch(`${API_BASE}/alerts/${id}/cancel`, {
    method: 'POST',
    headers: { 'x-user-role': role },
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to cancel alert');
  }
  return res.json();
}

export interface SachetCapAlert {
  identifier: string;
  sender: string;
  sent: string;
  status: string;
  msg_type: string;
  scope: string;
  event: string;
  urgency: string;
  severity: string;
  certainty: string;
  category: string;
  headline: string;
  description: string;
  instruction: string;
  area_desc: string;
  polygon?: string;
  effective: string;
  expires: string;
  source: string;
  imported?: boolean;
}

export async function getExternalSachetAlerts(): Promise<SachetCapAlert[]> {
  const res = await fetch(`${API_BASE}/alerts/external-sachet`);
  if (!res.ok) throw new Error('Failed to fetch SACHET / CAP external alerts');
  return res.json();
}

export async function ingestCapAlert(payload: Partial<SachetCapAlert>, role: string = 'ADMIN'): Promise<Alert> {
  const res = await fetch(`${API_BASE}/alerts/ingest-cap`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-user-role': role },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json();
    throw new Error(err.detail || 'Failed to ingest SACHET / CAP alert');
  }
  return res.json();
}

