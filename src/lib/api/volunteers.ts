import { apiFetch } from './client';

export interface BackendVolunteer {
  id: string;
  volunteer_code: string;
  name: string;
  phone: string;
  email: string;
  verification_status: string;
  availability_status: string;
  operating_area: string;
  operating_radius_km: number;
  latitude: number;
  longitude: number;
  skills: { id: string; skill: string; category: string; verification_status: string }[];
}

export async function getBackendVolunteers(): Promise<BackendVolunteer[]> {
  return apiFetch<BackendVolunteer[]>('/volunteers');
}

export async function getBackendVolunteerById(id: string): Promise<BackendVolunteer> {
  return apiFetch<BackendVolunteer>(`/volunteers/${id}`);
}

export async function updateBackendVolunteerAvailability(id: string, status: string): Promise<BackendVolunteer> {
  return apiFetch<BackendVolunteer>(`/volunteers/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ availability_status: status }),
  });
}
