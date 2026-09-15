import { apiFetch } from './client';

export interface BackendAgency {
  id: string;
  name: string;
  agency_type: string;
  registration_id: string;
  verification_status: string;
  operational_status: string;
  operating_region: string;
  contact_phone: string;
  latitude: number;
  longitude: number;
  capabilities: { id: string; capability: string; verification_status: string }[];
}

export async function getBackendAgencies(): Promise<BackendAgency[]> {
  return apiFetch<BackendAgency[]>('/agencies');
}

export async function getBackendAgencyById(id: string): Promise<BackendAgency> {
  return apiFetch<BackendAgency>(`/agencies/${id}`);
}

export async function getNearbyBackendAgencies(lat: number, lng: number, radiusKm: number = 10): Promise<BackendAgency[]> {
  return apiFetch<BackendAgency[]>(`/agencies/nearby?latitude=${lat}&longitude=${lng}&radius_km=${radiusKm}`);
}
