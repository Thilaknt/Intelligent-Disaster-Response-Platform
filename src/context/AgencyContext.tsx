import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  OperationalStatus,
  AgencyIncidentStatus,
  AgencyIncident,
  AgencyResponder,
  AgencyVehicle,
  AgencyResource,
  AgencyActivityItem,
  AgencyProfileData,
} from '../types/agency';
import {
  MOCK_AGENCY_PROFILE,
  MOCK_AGENCY_INCIDENTS,
  MOCK_AGENCY_RESPONDERS,
  MOCK_AGENCY_VEHICLES,
  MOCK_AGENCY_RESOURCES,
  MOCK_AGENCY_ACTIVITIES,
} from '../data/mockAgency';
import { getBackendIncidents, BackendIncident } from '../lib/api/incidents';
import { RealtimeClient, ConnectionStatus } from '../lib/api/websocket';
import { apiFetch } from '../lib/api/client';

interface AgencyContextType {
  profile: AgencyProfileData;
  operationalStatus: OperationalStatus;
  connectionStatus: ConnectionStatus;
  incidents: AgencyIncident[];
  selectedIncident: AgencyIncident | null;
  responders: AgencyResponder[];
  vehicles: AgencyVehicle[];
  resources: AgencyResource[];
  activities: AgencyActivityItem[];
  allAgencies: any[];
  currentAgencyId: string | null;
  switchAgency: (agencyId: string) => void;
  
  // Actions
  setOperationalStatus: (status: OperationalStatus) => void;
  setSelectedIncidentId: (id: string | null) => void;
  acceptResponseRequest: (incidentId: string) => void;
  declineResponseRequest: (incidentId: string, reason: string) => void;
  advanceIncidentStatus: (incidentId: string) => void;
  toggleResponderStatus: (responderId: string) => void;
  toggleVehicleStatus: (vehicleId: string) => void;
  adjustResourceCount: (resourceId: string, delta: number) => void;
  assignResponder: (incidentId: string, responderId: string, agencyId?: string, notes?: string, distanceKm?: number) => Promise<any>;
}

const AgencyContext = createContext<AgencyContextType | undefined>(undefined);

function mapBackendToAgencyIncident(b: BackendIncident): AgencyIncident {
  const priority: 'P1' | 'P2' | 'P3' =
    b.severity === 'P1_CRITICAL' ? 'P1' : b.severity === 'P2_HIGH' ? 'P2' : 'P3';

  // Normalize coordinates for vector map canvas fallback
  const x = Math.max(10, Math.min(90, ((b.longitude - 76.46) / (76.50 - 76.46)) * 100));
  const y = Math.max(10, Math.min(90, ((13.28 - b.latitude) / (13.28 - 13.24)) * 100));

  let category: AgencyIncident['category'] = 'Road Accident';
  if (b.incident_type === 'FLOOD') category = 'Urban Flood';
  else if (b.incident_type === 'ROAD_ACCIDENT') category = 'Road Accident';
  else if (b.incident_type === 'FIRE') category = 'Commercial Fire';
  else if (b.incident_type === 'MEDICAL') category = 'Medical Emergency';
  else if (b.incident_type === 'BUILDING_COLLAPSE') category = 'Structural Collapse';

  let parsedAiData = null;
  if (b.ai_analysis_data) {
    try {
      parsedAiData = typeof b.ai_analysis_data === 'string' ? JSON.parse(b.ai_analysis_data) : b.ai_analysis_data;
    } catch {}
  }

  const firstImageItem = (b.media_items || []).find(
    (m) => m.media_type === 'image' || m.mime_type?.startsWith('image/')
  );
  const BACKEND_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/api$/, '');
  const imageUrl = firstImageItem
    ? firstImageItem.object_key.startsWith('http')
      ? firstImageItem.object_key
      : `${BACKEND_BASE}${firstImageItem.object_key}`
    : undefined;

  return {
    id: b.public_incident_id || b.id,
    title: b.title,
    category,
    priority,
    priorityLabel: `${priority} — ${priority === 'P1' ? 'Critical' : priority === 'P2' ? 'High' : 'Moderate'}`,
    locationName: b.location_name,
    distanceKm: b.distance_km || 2.4,
    coordinates: { x, y },
    latitude: b.latitude,
    longitude: b.longitude,
    reportedAt: new Date(b.reported_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    reportedTimeAgo: 'Just now',
    requiredCapabilities: b.incident_type === 'FIRE' ? ['Fire Rescue', 'Ambulance'] : ['Medical Response', 'Rescue Support'],
    status: (b.status as any) || 'AWAITING_RESPONSE',
    description: b.description,
    source: 'Citizen SOS Report',
    reporterName: b.reporter_name || 'Anonymous Citizen',
    reportedByUserId: b.reported_by_user_id || null,
    evidence: {
      hasImage: Boolean(firstImageItem),
      hasVoice: Boolean(b.description && b.description.includes('transcript')),
      hasGps: true,
      imageUrl,
    },
    mediaItems: b.media_items || [],
    aiAnalysisData: parsedAiData,
    aiAnalysisStatus: b.ai_analysis_status || 'PENDING',
    capabilityMatchScore: b.capability_match_score || 95,
    matchedReason: {
      equipmentMatch: 'Rapid Response Unit Ready',
      etaMinutes: 5,
      capacityStatus: 'Available',
    },
  };
}

export const DEFAULT_DEMO_AGENCY_PROFILE: AgencyProfileData = {
  agencyName: 'Emergency Service 1',
  isVerified: true,
  agencyType: 'Fire & Rescue Service',
  registrationId: 'AGY-DEMO-01',
  operatingRegion: 'Demo Sector 1 — Fire & Structural Zone',
  baseLocation: 'Command Station Sector 1, Mangaluru',
  contactDesk: '+91 90001 00001 (DEMO)',
  capabilities: [
    'FIRE_SUPPRESSION',
    'SEARCH_RESCUE',
    'EVACUATION',
  ],
  activeCapacityText: 'Normal Operating Capacity (Ready for Dispatch)',
};

export const AgencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [profile, setProfile] = useState<AgencyProfileData>(DEFAULT_DEMO_AGENCY_PROFILE);
  const [allAgencies, setAllAgencies] = useState<any[]>([]);
  const [currentAgencyId, setCurrentAgencyId] = useState<string | null>(null);
  const [operationalStatus, setOperationalStatusState] = useState<OperationalStatus>('AVAILABLE');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('CONNECTING');
  const [incidents, setIncidents] = useState<AgencyIncident[]>([]);
  const [selectedIncidentId, setSelectedIncidentIdState] = useState<string | null>(null);
  const [responders, setResponders] = useState<AgencyResponder[]>(MOCK_AGENCY_RESPONDERS);
  const [vehicles, setVehicles] = useState<AgencyVehicle[]>(MOCK_AGENCY_VEHICLES);
  const [resources, setResources] = useState<AgencyResource[]>(MOCK_AGENCY_RESOURCES);
  const [activities, setActivities] = useState<AgencyActivityItem[]>(MOCK_AGENCY_ACTIVITIES);

  const switchAgency = (agencyId: string) => {
    setCurrentAgencyId(agencyId);
  };

  const selectedIncident = incidents.find((inc) => inc.id === selectedIncidentId) || incidents[0] || null;

  const addActivity = (eventText: string, incidentId?: string, type: AgencyActivityItem['type'] = 'status_change') => {
    const newActivity: AgencyActivityItem = {
      id: `act-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      eventText,
      incidentId,
      type,
    };
    setActivities((prev) => [newActivity, ...prev]);
  };

  const setOperationalStatus = (status: OperationalStatus) => {
    setOperationalStatusState(status);
    addActivity(`Agency status changed to ${status}`, undefined, 'status_change');
  };

  const setSelectedIncidentId = (id: string | null) => {
    setSelectedIncidentIdState(id);
  };

  const acceptResponseRequest = (incidentId: string) => {
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          return {
            ...inc,
            status: 'ACCEPTED',
            assignedResponderUnit: 'Fire Engine FR-04',
          };
        }
        return inc;
      })
    );

    // Sync to backend asynchronously
    apiFetch(`/incidents/${incidentId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'ACCEPTED' }),
    }).catch((e) => console.info('Backend status sync:', e.message));

    // Update vehicle status
    setVehicles((prev) =>
      prev.map((v) => (v.id === 'FIRE-01' ? { ...v, status: 'Responding', currentAssignment: incidentId } : v))
    );

    addActivity(`Accepted response assignment for ${incidentId}`, incidentId, 'responder');
  };

  const declineResponseRequest = (incidentId: string, reason: string) => {
    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          return {
            ...inc,
            declineReason: reason,
          };
        }
        return inc;
      })
    );

    addActivity(`Declined assignment for ${incidentId} (Reason: ${reason})`, incidentId, 'system');
  };

  const advanceIncidentStatus = (incidentId: string) => {
    const nextStatusMap: Record<AgencyIncidentStatus, AgencyIncidentStatus> = {
      AWAITING_RESPONSE: 'ACCEPTED',
      ASSIGNED: 'ACCEPTED',
      ACCEPTED: 'EN_ROUTE',
      EN_ROUTE: 'ARRIVED',
      ARRIVED: 'RESPONDING',
      RESPONDING: 'RESOLVED',
      RESOLVED: 'RESOLVED',
    };

    setIncidents((prev) =>
      prev.map((inc) => {
        if (inc.id === incidentId) {
          const next = nextStatusMap[inc.status];
          addActivity(`Incident ${incidentId} status changed from ${inc.status} to ${next}`, incidentId, 'status_change');

          // Sync to backend asynchronously
          apiFetch(`/incidents/${incidentId}`, {
            method: 'PATCH',
            body: JSON.stringify({ status: next }),
          }).catch((e) => console.info('Backend status sync:', e.message));

          return { ...inc, status: next };
        }
        return inc;
      })
    );
  };

  const toggleResponderStatus = (responderId: string) => {
    setResponders((prev) =>
      prev.map((r) => {
        if (r.id === responderId) {
          const nextStatus = r.status === 'Available' ? 'Off Duty' : 'Available';
          addActivity(`Responder ${r.name} status updated to ${nextStatus}`, undefined, 'responder');
          return { ...r, status: nextStatus };
        }
        return r;
      })
    );
  };

  const toggleVehicleStatus = (vehicleId: string) => {
    setVehicles((prev) =>
      prev.map((v) => {
        if (v.id === vehicleId) {
          const nextStatus = v.status === 'Available' ? 'Maintenance' : 'Available';
          addActivity(`Vehicle ${v.code} status updated to ${nextStatus}`, undefined, 'system');
          return { ...v, status: nextStatus };
        }
        return v;
      })
    );
  };

  const adjustResourceCount = (resourceId: string, delta: number) => {
    setResources((prev) =>
      prev.map((res) => {
        if (res.id === resourceId) {
          const newAvailable = Math.max(0, Math.min(res.totalCount, res.availableCount + delta));
          const isLowStock = newAvailable <= res.minThreshold;
          addActivity(`Adjusted inventory for ${res.name} to ${newAvailable} ${res.unitLabel}`, undefined, 'system');
          return {
            ...res,
            availableCount: newAvailable,
            isLowStock,
          };
        }
        return res;
      })
    );
  };

  const assignResponder = async (
    incidentId: string,
    responderId: string,
    agencyId?: string,
    notes?: string,
    distanceKm?: number
  ) => {
    const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
    const res = await fetch(`${API_BASE}/assignments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-role': 'ADMIN',
      },
      body: JSON.stringify({
        incident_id: incidentId,
        responder_id: responderId,
        agency_id: agencyId,
        notes: notes || 'Dispatched by Administrative Command',
        distance_km: distanceKm || 2.4,
      }),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || 'Failed to dispatch responder');
    }

    const data = await res.json();

    setIncidents((prev) =>
      prev.map((i) =>
        i.id === incidentId
          ? {
              ...i,
              status: 'ASSIGNED',
              activeAssignment: data,
              assignedResponderUnit: data.responder_name ? `Responder ${data.responder_name}` : i.assignedResponderUnit,
            }
          : i
      )
    );

    addActivity(
      `Dispatched responder ${data.responder_name || responderId} to incident ${incidentId}`,
      incidentId,
      'responder'
    );

    return data;
  };

  // Real-Time WebSocket & Initial REST Hydration
  useEffect(() => {
    // 1. Initial REST fetch
    getBackendIncidents()
      .then((backendList) => {
        const mapped = (backendList || []).map(mapBackendToAgencyIncident);
        setIncidents(mapped);
        if (mapped.length > 0) {
          setSelectedIncidentIdState((curr) => (curr && mapped.some((m) => m.id === curr) ? curr : mapped[0].id));
        } else {
          setSelectedIncidentIdState(null);
        }
      })
      .catch((err) => {
        console.warn('Initial backend incidents fetch skipped:', err.message);
      });

    // 2. Real-time WebSocket connection
    const client = new RealtimeClient({
      onStatusChange: (st) => {
        setConnectionStatus(st);
        if (st === 'CONNECTED') {
          // Reconcile with REST on connect/reconnect
          getBackendIncidents()
            .then((backendList) => {
              const mapped = (backendList || []).map(mapBackendToAgencyIncident);
              setIncidents(mapped);
              if (mapped.length > 0) {
                setSelectedIncidentIdState((curr) => (curr && mapped.some((m) => m.id === curr) ? curr : mapped[0].id));
              } else {
                setSelectedIncidentIdState(null);
              }
            })
            .catch(() => {});
        }
      },
      onIncidentCreated: (newInc) => {
        const agencyInc = mapBackendToAgencyIncident({
          id: newInc.id,
          public_incident_id: newInc.public_incident_id || newInc.id,
          title: newInc.title,
          incident_type: newInc.type,
          description: newInc.description,
          severity: newInc.severity,
          status: newInc.status,
          location_name: newInc.location_name,
          latitude: newInc.location?.lat ?? 13.2625,
          longitude: newInc.location?.lng ?? 76.4788,
          distance_km: newInc.distance_km || 0.0,
          capability_match_score: newInc.capability_match_score || 0,
          reported_at: newInc.reported_at,
          reporter_name: newInc.reporter_name || 'Anonymous Citizen',
          reported_by_user_id: newInc.reported_by_user_id || null,
          media_items: newInc.media_items || [],
        });

        setIncidents((prev) => {
          const idx = prev.findIndex((i) => i.id === agencyInc.id);
          if (idx >= 0) {
            const copy = [...prev];
            const existingMedia = copy[idx].evidence?.imageUrl ? copy[idx].evidence : agencyInc.evidence;
            copy[idx] = {
              ...copy[idx],
              ...agencyInc,
              evidence: {
                ...agencyInc.evidence,
                hasImage: agencyInc.evidence.hasImage || Boolean(copy[idx].evidence?.imageUrl),
                imageUrl: agencyInc.evidence.imageUrl || copy[idx].evidence?.imageUrl,
              },
              mediaItems: agencyInc.mediaItems.length > 0 ? agencyInc.mediaItems : copy[idx].mediaItems,
            };
            return copy;
          }
          return [agencyInc, ...prev];
        });
        setSelectedIncidentIdState((curr) => curr || agencyInc.id);

        addActivity(
          `Live Incident Received: ${agencyInc.id} (${agencyInc.title}) reported by ${agencyInc.reporterName}`,
          agencyInc.id,
          'status_change'
        );
      },
      onIncidentStatusChanged: (statusPayload) => {
        setIncidents((prev) =>
          prev.map((i) => {
            if (i.id === statusPayload.public_incident_id || i.id === statusPayload.id) {
              return { ...i, status: statusPayload.status as any };
            }
            return i;
          })
        );
        addActivity(
          `Incident ${statusPayload.public_incident_id || statusPayload.id} status updated to ${statusPayload.status}`,
          statusPayload.id,
          'status_change'
        );
      },
      onIncidentUpdated: (updatedInc) => {
        const BACKEND_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api').replace(/\/api$/, '');
        setIncidents((prev) =>
          prev.map((i) => {
            if (i.id === updatedInc.public_incident_id || i.id === updatedInc.id) {
              let parsedAiData = i.aiAnalysisData;
              if (updatedInc.ai_analysis_data) {
                try {
                  parsedAiData = typeof updatedInc.ai_analysis_data === 'string' ? JSON.parse(updatedInc.ai_analysis_data) : updatedInc.ai_analysis_data;
                } catch {}
              }

              const newMediaItems = updatedInc.media_items || i.mediaItems;
              const firstImageItem = (newMediaItems || []).find(
                (m: any) => m.media_type === 'image' || m.mime_type?.startsWith('image/')
              );
              const newImageUrl = firstImageItem
                ? firstImageItem.object_key.startsWith('http')
                  ? firstImageItem.object_key
                  : `${BACKEND_BASE}${firstImageItem.object_key}`
                : i.evidence?.imageUrl;

              return {
                ...i,
                title: updatedInc.title || i.title,
                status: updatedInc.status || i.status,
                aiAnalysisStatus: updatedInc.ai_analysis_status || i.aiAnalysisStatus,
                aiAnalysisData: parsedAiData,
                mediaItems: newMediaItems,
                evidence: {
                  ...i.evidence,
                  hasImage: Boolean(firstImageItem) || i.evidence?.hasImage || false,
                  imageUrl: newImageUrl,
                },
              };
            }
            return i;
          })
        );
      },
      onAssignmentEvent: (event, payload) => {
        const assign = payload.assignment;
        const inc = payload.incident;
        const targetIncId = inc?.public_incident_id || inc?.id || assign?.public_incident_id || assign?.incident_id;

        if (targetIncId) {
          setIncidents((prev) =>
            prev.map((i) => {
              if (i.id === targetIncId || (assign?.incident_id && i.id === assign.incident_id)) {
                const updatedStatus = inc?.status || assign?.status || i.status;
                return {
                  ...i,
                  status: updatedStatus as any,
                  activeAssignment: assign || i.activeAssignment,
                  assignedResponderUnit: assign?.responder_name ? `Responder ${assign.responder_name}` : i.assignedResponderUnit,
                  declineReason: assign?.decline_reason || i.declineReason,
                };
              }
              return i;
            })
          );
        }

        const eventTextMap: Record<string, string> = {
          'assignment.created': `Dispatch Order Created: Responder assigned to ${targetIncId}`,
          'assignment.accepted': `Dispatch Acknowledged: Responder accepted assignment for ${targetIncId}`,
          'assignment.declined': `Dispatch Declined: Responder declined assignment for ${targetIncId}`,
          'assignment.en_route': `Tactical Movement: Responder en route to ${targetIncId}`,
          'assignment.arrived': `Scene Arrival: Responder arrived on scene at ${targetIncId}`,
          'assignment.responding': `Action Underway: Active response in progress at ${targetIncId}`,
          'incident.resolved': `Incident Resolved: Successful outcome recorded for ${targetIncId}`,
        };
        addActivity(eventTextMap[event] || `Dispatch Event: ${event}`, targetIncId, 'responder');
      },
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, []);

  // Dynamic Organization & Scoped Responders Fetching
  useEffect(() => {
    const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
    let isMounted = true;

    const loadAgencyData = async () => {
      try {
        // 1. Fetch all registered demo agencies
        const res = await fetch(`${API_BASE}/agencies`);
        if (!res.ok) return;
        const agenciesList = await res.json();
        if (!isMounted) return;
        setAllAgencies(agenciesList);

        // 2. Resolve active agency ID based on logged-in user or selection
        let targetId = currentAgencyId;
        const storedUser = localStorage.getItem('resq_auth_user');
        if (storedUser) {
          try {
            const u = JSON.parse(storedUser);
            if (u.agency_id) {
              targetId = u.agency_id;
            }
          } catch (e) {}
        }

        if (!targetId && agenciesList.length > 0) {
          targetId = agenciesList[0].id;
        }

        if (targetId && isMounted) {
          setCurrentAgencyId(targetId);

          // 3. Load full profile of target agency
          const detailRes = await fetch(`${API_BASE}/agencies/${targetId}`);
          if (detailRes.ok) {
            const detailData = await detailRes.json();
            if (isMounted) {
              setProfile({
                agencyName: detailData.name,
                isVerified: detailData.verification_status === 'VERIFIED',
                agencyType: detailData.agency_type.replace('_', ' '),
                registrationId: detailData.registration_id,
                operatingRegion: detailData.operating_region || 'Demo Sector HQ',
                baseLocation: `${detailData.operating_region || 'Demo Station'} (Lat: ${detailData.latitude}, Lng: ${detailData.longitude})`,
                contactDesk: detailData.contact_phone || '+91 90001 00001 (DEMO)',
                capabilities: (detailData.capabilities || []).map((c: any) => c.capability || c),
                activeCapacityText: `${detailData.operational_status || 'AVAILABLE'} (${detailData.responder_count ?? 2} Responders on Duty)`,
              });
              if (detailData.operational_status) {
                setOperationalStatusState(detailData.operational_status);
              }
            }
          }

          // 4. Load responders SCOPED ONLY to this agency
          const respRes = await fetch(`${API_BASE}/responders?agency_id=${targetId}`);
          if (respRes.ok) {
            const respList = await respRes.json();
            if (isMounted) {
              const mappedResponders: AgencyResponder[] = respList.map((r: any) => ({
                id: r.id,
                name: r.name,
                role: r.role || 'Field Responder',
                designation: r.designation || 'Specialist',
                status: r.status === 'AVAILABLE' ? 'Available' : 'Busy',
                phone: r.phone || '',
                currentAssignment: null,
                capabilities: (r.capabilities || []).map((c: any) => c.capability || c),
                latitude: r.latitude,
                longitude: r.longitude,
              }));
              setResponders(mappedResponders);
            }
          }
        }
      } catch (err) {
        console.warn('Error loading organization data:', err);
      }
    };

    loadAgencyData();

    return () => {
      isMounted = false;
    };
  }, [currentAgencyId]);

  return (
    <AgencyContext.Provider
      value={{
        profile,
        operationalStatus,
        connectionStatus,
        incidents,
        selectedIncident,
        responders,
        vehicles,
        resources,
        activities,
        allAgencies,
        currentAgencyId,
        switchAgency,
        setOperationalStatus,
        setSelectedIncidentId,
        acceptResponseRequest,
        declineResponseRequest,
        advanceIncidentStatus,
        toggleResponderStatus,
        toggleVehicleStatus,
        adjustResourceCount,
        assignResponder,
      }}
    >
      {children}
    </AgencyContext.Provider>
  );
};

export const useAgency = (): AgencyContextType => {
  const context = useContext(AgencyContext);
  if (!context) {
    throw new Error('useAgency must be used within an AgencyProvider');
  }
  return context;
};
