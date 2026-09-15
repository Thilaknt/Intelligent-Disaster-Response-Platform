const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

export interface AnalyticsOverview {
  total_incidents: number;
  active_incidents: number;
  resolved_incidents: number;
  cancelled_incidents: number;
  incidents_by_severity: Record<string, number>;
  incidents_by_source: Record<string, number>;
  incidents_by_type: Record<string, number>;
  incidents_by_date: Record<string, number>;
  avg_response_time_seconds: number;
  avg_resolution_time_seconds: number;
  data_source: string;
}

export interface TimingMilestone {
  average: number;
  min: number;
  max: number;
  observations: number;
}

export interface AnalyticsResponseTiming {
  report_to_assignment: TimingMilestone;
  assignment_to_acceptance: TimingMilestone;
  acceptance_to_en_route: TimingMilestone;
  en_route_to_arrived: TimingMilestone;
  arrived_to_responding: TimingMilestone;
  responding_to_resolved: TimingMilestone;
  total_assignments_analyzed: number;
}

export interface AnalyticsAgency {
  agency_id: string;
  agency_name: string;
  agency_code?: string;
  service_type: string;
  responders_count: number;
  incidents_assigned: number;
  incidents_resolved: number;
  active_assignments: number;
  completion_rate_pct: number;
}

export interface AnalyticsResource {
  total_resources_types: number;
  total_inventory_units: number;
  available_units: number;
  deployed_units: number;
  utilization_percentage: number;
  resources_by_category: Record<string, number>;
  resources_by_status: Record<string, number>;
  resource_shortages: Array<{
    id: string;
    resource_name: string;
    quantity: number;
    unit: string;
    status: string;
  }>;
}

export interface AnalyticsShelter {
  total_shelters: number;
  operational_shelters: number;
  full_shelters: number;
  total_capacity: number;
  current_occupancy: number;
  available_capacity: number;
  utilization_percentage: number;
  shelters_by_type: Record<string, number>;
}

export interface AnalyticsRelief {
  total_requests: number;
  total_quantity_requested: number;
  total_quantity_allocated: number;
  total_quantity_distributed: number;
  pending_requests: number;
  fulfilled_requests: number;
  distribution_progress_pct: number;
  requests_by_type: Record<string, number>;
  requests_by_priority: Record<string, number>;
}

export interface AnalyticsRecovery {
  total_tasks: number;
  completed_tasks: number;
  in_progress_tasks: number;
  blocked_tasks: number;
  planned_tasks: number;
  overall_recovery_pct: number;
  tasks_by_type: Record<string, number>;
}

export interface AnalyticsDamage {
  total_assessments: number;
  human_verified_assessments: number;
  people_affected: number;
  people_evacuated: number;
  people_injured: number;
  fatalities: number;
  buildings_damaged: number;
  roads_damaged: number;
  infrastructure_damaged: number;
  assessments_by_level: Record<string, number>;
  data_notice: string;
}

export interface AnalyticsRisk {
  active_risk_zones: number;
  total_risk_zones: number;
  risk_zones_by_hazard: Record<string, number>;
  risk_zones_by_severity: Record<string, number>;
  total_preparedness_plans: number;
  completed_plans: number;
  overall_readiness_pct: number;
  active_resq_internal_alerts: number;
  active_external_sachet_alerts: number;
}

export interface SystemHealthStatus {
  status: string;
  timestamp: string;
  components: {
    application: string;
    database: string;
    gemini: string;
    weather: string;
    sachet: string;
    websocket: string;
  };
  active_websocket_connections?: number;
}

export async function fetchAnalyticsOverview(): Promise<AnalyticsOverview> {
  const res = await fetch(`${API_BASE}/analytics/overview`);
  if (!res.ok) throw new Error('Failed to fetch analytics overview');
  return res.json();
}

export async function fetchAnalyticsResponse(): Promise<AnalyticsResponseTiming> {
  const res = await fetch(`${API_BASE}/analytics/response`);
  if (!res.ok) throw new Error('Failed to fetch response analytics');
  return res.json();
}

export async function fetchAnalyticsAgencies(): Promise<AnalyticsAgency[]> {
  const res = await fetch(`${API_BASE}/analytics/agencies`);
  if (!res.ok) throw new Error('Failed to fetch agency analytics');
  return res.json();
}

export async function fetchAnalyticsResources(): Promise<AnalyticsResource> {
  const res = await fetch(`${API_BASE}/analytics/resources`);
  if (!res.ok) throw new Error('Failed to fetch resource analytics');
  return res.json();
}

export async function fetchAnalyticsShelters(): Promise<AnalyticsShelter> {
  const res = await fetch(`${API_BASE}/analytics/shelters`);
  if (!res.ok) throw new Error('Failed to fetch shelter analytics');
  return res.json();
}

export async function fetchAnalyticsRelief(): Promise<AnalyticsRelief> {
  const res = await fetch(`${API_BASE}/analytics/relief`);
  if (!res.ok) throw new Error('Failed to fetch relief analytics');
  return res.json();
}

export async function fetchAnalyticsRecovery(): Promise<AnalyticsRecovery> {
  const res = await fetch(`${API_BASE}/analytics/recovery`);
  if (!res.ok) throw new Error('Failed to fetch recovery analytics');
  return res.json();
}

export async function fetchAnalyticsDamage(): Promise<AnalyticsDamage> {
  const res = await fetch(`${API_BASE}/analytics/damage`);
  if (!res.ok) throw new Error('Failed to fetch damage analytics');
  return res.json();
}

export async function fetchAnalyticsRisk(): Promise<AnalyticsRisk> {
  const res = await fetch(`${API_BASE}/analytics/risk`);
  if (!res.ok) throw new Error('Failed to fetch risk analytics');
  return res.json();
}

export async function fetchSystemHealth(): Promise<SystemHealthStatus> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Failed to fetch system health status');
  return res.json();
}
