const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export type RecoveryTaskType =
  | 'ROAD_REPAIR'
  | 'BUILDING_REPAIR'
  | 'POWER_RESTORATION'
  | 'WATER_RESTORATION'
  | 'DEBRIS_CLEARANCE'
  | 'SHELTER_REPAIR'
  | 'MEDICAL_RECOVERY'
  | 'INFRASTRUCTURE_REPAIR'
  | 'ENVIRONMENTAL_CLEANUP'
  | 'OTHER';

export type RecoveryPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type RecoveryStatus =
  | 'PLANNED'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'BLOCKED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface RecoveryTask {
  id: string;
  incident_id?: string;
  damage_assessment_id?: string;
  title: string;
  description?: string;
  task_type: RecoveryTaskType;
  responsible_agency_id: string;
  assigned_to?: string;
  priority: RecoveryPriority;
  status: RecoveryStatus;
  progress_percent: number;
  target_date?: string;
  started_at?: string;
  completed_at?: string;
  notes?: string;
  created_by?: string;
  created_at: string;
  updated_at: string;
}

export interface RecoveryOverviewMetrics {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  overall_recovery_pct: number;
  tasks: RecoveryTask[];
}

export interface CreateRecoveryTaskPayload {
  incident_id?: string;
  damage_assessment_id?: string;
  title: string;
  description?: string;
  task_type: RecoveryTaskType;
  responsible_agency_id: string;
  assigned_to?: string;
  priority?: RecoveryPriority;
  progress_percent?: number;
  target_date?: string;
  notes?: string;
  created_by?: string;
}

export interface UpdateRecoveryTaskPayload {
  title?: string;
  description?: string;
  assigned_to?: string;
  priority?: RecoveryPriority;
  status?: RecoveryStatus;
  progress_percent?: number;
  target_date?: string;
  notes?: string;
}

export async function fetchRecoveryTasks(incidentId?: string, agencyId?: string): Promise<RecoveryOverviewMetrics> {
  const query = new URLSearchParams();
  if (incidentId) query.append('incident_id', incidentId);
  if (agencyId) query.append('agency_id', agencyId);
  const queryString = query.toString() ? `?${query.toString()}` : '';

  const res = await fetch(`${API_BASE}/recovery/tasks${queryString}`);
  if (!res.ok) throw new Error(`Failed to fetch recovery tasks: ${res.statusText}`);
  return res.json();
}

export async function createRecoveryTask(payload: CreateRecoveryTaskPayload): Promise<RecoveryTask> {
  const res = await fetch(`${API_BASE}/recovery/tasks`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to create recovery task');
  }
  return res.json();
}

export async function updateRecoveryTask(id: string, payload: UpdateRecoveryTaskPayload): Promise<RecoveryTask> {
  const res = await fetch(`${API_BASE}/recovery/tasks/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to update recovery task');
  }
  return res.json();
}

export async function startRecoveryTask(id: string): Promise<RecoveryTask> {
  const res = await fetch(`${API_BASE}/recovery/tasks/${id}/start`, {
    method: 'POST'
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to start recovery task');
  }
  return res.json();
}

export async function completeRecoveryTask(id: string): Promise<RecoveryTask> {
  const res = await fetch(`${API_BASE}/recovery/tasks/${id}/complete`, {
    method: 'POST'
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to complete recovery task');
  }
  return res.json();
}

export async function blockRecoveryTask(id: string, notes?: string): Promise<RecoveryTask> {
  const res = await fetch(`${API_BASE}/recovery/tasks/${id}/block`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ notes })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Failed to block recovery task');
  }
  return res.json();
}
