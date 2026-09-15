import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Building2,
  Users,
  AlertOctagon,
  Award,
  FileText,
  Radio,
  LogOut,
  MapPin,
  CheckCircle,
  ExternalLink,
  Phone,
  X,
  Bell,
  MessageSquare,
  HeartHandshake,
  BarChart3,
} from 'lucide-react';
import { AdminServicesTab } from '../components/admin/AdminServicesTab';
import { CommunityContributorsTab } from '../components/agency/CommunityContributorsTab';
import { IncidentList } from '../components/agency/IncidentList';
import { IncidentDetail } from '../components/agency/IncidentDetail';
import { PriorityIncident } from '../components/agency/PriorityIncident';
import { ActivityTimeline } from '../components/agency/ActivityTimeline';
import { ResponseMap } from '../components/agency/ResponseMap';
import { AgencyProvider, useAgency } from '../context/AgencyContext';
import { RealtimeClient, IncidentCreatedPayload } from '../lib/api/websocket';
import { NotificationCenterModal } from '../components/notifications/NotificationCenterModal';
import { BeforeDisasterSection } from '../components/admin/BeforeDisasterSection';
import { RecoveryReliefSection } from '../components/admin/RecoveryReliefSection';
import { AnalyticsIntelligenceSection } from '../components/admin/AnalyticsIntelligenceSection';

type AdminTab = 'services' | 'responders' | 'incidents' | 'contributors' | 'audit' | 'overview' | 'before_disaster' | 'recovery_relief' | 'analytics';

interface LiveIncidentAlert {
  incident: IncidentCreatedPayload;
  eligibleServices: string[];
}

const AdminCommandCenterContent: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<AdminTab>('services');
  const [inspectIncidentId, setInspectIncidentId] = useState<string | null>(null);
  const [allResponders, setAllResponders] = useState<any[]>([]);
  const [loadingResponders, setLoadingResponders] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [liveIncidentAlert, setLiveIncidentAlert] = useState<LiveIncidentAlert | null>(null);
  const [servicesList, setServicesList] = useState<any[]>([]);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [unreadNotifsCount, setUnreadNotifsCount] = useState(0);

  const { incidents } = useAgency();
  const inspectedIncident = incidents.find((i) => i.id === inspectIncidentId) || null;

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const fetchUnreadCount = async () => {
    try {
      const res = await fetch(`${API_BASE}/notifications?unread_only=true`);
      if (res.ok) {
        const data = await res.json();
        setUnreadNotifsCount(data.length);
      }
    } catch {}
  };

  useEffect(() => {
    fetchUnreadCount();
    // Check if user is logged in
    const storedUser = localStorage.getItem('resq_auth_user');
    if (storedUser) {
      try {
        const u = JSON.parse(storedUser);
        setCurrentUser(u);
      } catch (e) {
        localStorage.removeItem('resq_auth_user');
      }
    }

    // Fetch registered services for matching
    fetch(`${API_BASE}/agencies`)
      .then((res) => res.json())
      .then((data) => setServicesList(data))
      .catch(() => {});
  }, []);

  const getEligibleServicesForIncident = (type: string, services: any[]): string[] => {
    const list = services.length > 0 ? services : [
      { name: 'Emergency Service 1', capabilities: [{ capability: 'FIRE_SUPPRESSION' }, { capability: 'SEARCH_RESCUE' }] },
      { name: 'Emergency Service 2', capabilities: [{ capability: 'MEDICAL_RESPONSE' }, { capability: 'AMBULANCE_RESPONSE' }] },
      { name: 'Emergency Service 3', capabilities: [{ capability: 'SECURITY' }, { capability: 'TRAFFIC_CONTROL' }] },
      { name: 'Emergency Service 4', capabilities: [{ capability: 'SEARCH_RESCUE' }, { capability: 'URBAN_SEARCH_RESCUE' }] },
      { name: 'Emergency Service 5', capabilities: [{ capability: 'RELIEF_DISTRIBUTION' }, { capability: 'FIRST_AID' }] },
    ];

    const incTypeUpper = (type || '').toUpperCase();
    const matched: string[] = [];

    list.forEach((s) => {
      const caps = (s.capabilities || []).map((c: any) => c.capability || c);
      if (incTypeUpper === 'FIRE') {
        if (caps.includes('FIRE_SUPPRESSION') || caps.includes('SEARCH_RESCUE') || caps.includes('AMBULANCE_RESPONSE')) {
          matched.push(s.name);
        }
      } else if (incTypeUpper === 'FLOOD') {
        if (caps.includes('EVACUATION') || caps.includes('SEARCH_RESCUE') || caps.includes('RELIEF_DISTRIBUTION')) {
          matched.push(s.name);
        }
      } else if (incTypeUpper === 'MEDICAL' || incTypeUpper === 'ROAD_ACCIDENT') {
        if (caps.includes('MEDICAL_RESPONSE') || caps.includes('FIRST_AID') || caps.includes('AMBULANCE_RESPONSE') || caps.includes('TRAFFIC_CONTROL')) {
          matched.push(s.name);
        }
      } else {
        if (caps.includes('SEARCH_RESCUE') || caps.includes('EVACUATION')) {
          matched.push(s.name);
        }
      }
    });

    return matched.length > 0 ? matched : ['Emergency Service 1', 'Emergency Service 2', 'Emergency Service 3'];
  };

  // Real-time WebSocket connection for Admin Command Center
  useEffect(() => {
    const client = new RealtimeClient({
      onIncidentCreated: (newIncident) => {
        const eligible = newIncident.eligible_services?.map((s) => s.name) || getEligibleServicesForIncident(newIncident.type, servicesList);
        setLiveIncidentAlert({
          incident: newIncident,
          eligibleServices: eligible,
        });
        setUnreadNotifsCount((prev) => prev + 1);
      },
    });

    client.connect();

    return () => {
      client.disconnect();
    };
  }, [servicesList]);

  const fetchResponders = async () => {
    setLoadingResponders(true);
    try {
      const res = await fetch(`${API_BASE}/responders`);
      if (res.ok) {
        const data = await res.json();
        setAllResponders(data);
      }
    } catch (e) {
      console.warn('Could not load responders:', e);
    } finally {
      setLoadingResponders(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'responders') {
      fetchResponders();
    }
  }, [activeTab]);

  const handleLogout = () => {
    localStorage.removeItem('resq_auth_token');
    localStorage.removeItem('resq_auth_user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col font-sans">
      {/* Admin Top Navigation Bar */}
      <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-40 px-4 sm:px-6 py-3 shadow-md">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-700 text-white flex items-center justify-center shadow-xs">
              <ShieldAlert className="w-5 h-5 text-cyan-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base tracking-tight text-white">ResQ AI</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-800/80 text-cyan-200 font-bold border border-cyan-700">
                  ADMIN COMMAND CENTER
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium block">
                Highest Operational Tier &bull; Regional Governance &bull; Disaster Management & Response Grid
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Admin Contact Information */}
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-xs font-bold text-white">{currentUser?.name || 'Administrator'}</span>
              <div className="flex items-center justify-end gap-2 text-[10px] font-mono">
                <span className="text-cyan-400">{currentUser?.email || 'admin@resq.ai'}</span>
                <span className="text-slate-500">&bull;</span>
                <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                  <Phone className="w-2.5 h-2.5" />
                  {currentUser?.phone || '7892300541'}
                </span>
              </div>
            </div>

            <button
              onClick={() => setShowNotifModal(true)}
              className="relative p-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center"
              title="Notification & SMS Dispatch Center"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifsCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow-xs animate-pulse">
                  {unreadNotifsCount > 9 ? '9+' : unreadNotifsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => navigate('/agency')}
              className="px-3 py-1.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-semibold transition-colors cursor-pointer hidden md:flex items-center gap-1.5"
            >
              <span>Service Portal</span>
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-red-950/80 border border-red-800/60 hover:bg-red-900 text-red-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Live Emergency Report In-Dashboard Alert Popup (Prompt Requirement) */}
      {liveIncidentAlert && (
        <div className="fixed inset-0 z-50 bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl border-2 border-red-500 max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-red-100 border border-red-200 flex items-center justify-center text-red-600">
                  <AlertOctagon className="w-6 h-6 animate-pulse" />
                </div>
                <div>
                  <span className="text-[11px] font-mono font-extrabold text-red-600 uppercase tracking-widest block">
                    🚨 NEW EMERGENCY REPORT
                  </span>
                  <h2 className="text-lg font-black text-slate-900 leading-tight">
                    {liveIncidentAlert.incident.title}
                  </h2>
                </div>
              </div>
              <button
                onClick={() => setLiveIncidentAlert(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2.5 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Priority:</span>
                <span className="font-extrabold text-red-700 bg-red-100 border border-red-200 px-2 py-0.5 rounded-md font-mono">
                  {liveIncidentAlert.incident.severity || 'P1 — CRITICAL'}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <span className="text-slate-500 font-medium">Location:</span>
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {liveIncidentAlert.incident.location_name}
                </span>
              </div>

              {liveIncidentAlert.incident.reporter_name && (
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Reporter:</span>
                  <span className="font-medium text-slate-700">{liveIncidentAlert.incident.reporter_name}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-medium block mb-1.5">
                  Matched Demonstration Services:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {liveIncidentAlert.eligibleServices.map((svcName) => (
                    <span
                      key={svcName}
                      className="font-bold text-cyan-900 bg-cyan-100 border border-cyan-200 px-2.5 py-1 rounded-lg text-xs flex items-center gap-1 shadow-2xs"
                    >
                      <Building2 className="w-3 h-3 text-cyan-700" />
                      {svcName}
                    </span>
                  ))}
                </div>
              </div>

              {/* Nearby Eligible Responders Spatial Match */}
              <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-200">
                <span className="text-slate-500 font-medium">Nearby Eligible Responders:</span>
                <span className="font-extrabold text-indigo-800 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md font-mono">
                  {liveIncidentAlert.incident.nearby_responders_count !== undefined
                    ? `${liveIncidentAlert.incident.nearby_responders_count} within operating radius (5.0 km)`
                    : '2 within operating radius (5.0 km)'}
                </span>
              </div>

              {/* Admin Cellular SMS Dispatch Status */}
              <div className="flex items-center justify-between text-xs pt-1">
                <span className="text-slate-500 font-medium">Admin SMS Dispatch (7892300541):</span>
                <span className="font-bold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md font-mono flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                  Demo SMS queued
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <button
                onClick={() => {
                  const incId = liveIncidentAlert.incident.public_incident_id || liveIncidentAlert.incident.id;
                  setLiveIncidentAlert(null);
                  setActiveTab('incidents');
                  setInspectIncidentId(incId);
                }}
                className="flex-1 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Radio className="w-4 h-4 text-white animate-pulse" />
                <span>VIEW INCIDENT</span>
              </button>

              <button
                onClick={() => setLiveIncidentAlert(null)}
                className="px-4 py-3 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700 font-bold text-xs transition-colors cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Layout */}
      <div className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 py-6 flex flex-col md:flex-row gap-6">
        {/* Admin Navigation Sidebar */}
        <aside className="w-full md:w-64 shrink-0 space-y-2">
          <div className="bg-white p-3 rounded-3xl border border-slate-200 shadow-xs space-y-1">
            <button
              onClick={() => setActiveTab('services')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'services'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Building2 className="w-4 h-4" />
              <span>Emergency Services</span>
            </button>

            <button
              onClick={() => setActiveTab('responders')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'responders'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>All Responders</span>
            </button>

            <button
              onClick={() => setActiveTab('incidents')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'incidents'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <AlertOctagon className="w-4 h-4" />
              <span>Incident Command</span>
            </button>

            <button
              onClick={() => setActiveTab('contributors')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'contributors'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Award className="w-4 h-4" />
              <span>Community Heroes</span>
            </button>

            <button
              onClick={() => setActiveTab('before_disaster')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'before_disaster'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 hover:text-emerald-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-emerald-500" />
              <span>Before-Disaster Grid</span>
            </button>

            <button
              onClick={() => setActiveTab('recovery_relief')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'recovery_relief'
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'text-amber-700 bg-amber-50 hover:bg-amber-100 hover:text-amber-900'
              }`}
            >
              <HeartHandshake className="w-4 h-4 text-amber-500" />
              <span>Recovery & Relief</span>
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'analytics'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'text-indigo-700 bg-indigo-50 hover:bg-indigo-100 hover:text-indigo-900'
              }`}
            >
              <BarChart3 className="w-4 h-4 text-indigo-500" />
              <span>Analytics & Resilience</span>
            </button>

            <button
              onClick={() => setActiveTab('overview')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <Radio className="w-4 h-4" />
              <span>Regional GIS Map</span>
            </button>

            <button
              onClick={() => setActiveTab('audit')}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'audit'
                  ? 'bg-cyan-700 text-white shadow-xs'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <FileText className="w-4 h-4" />
              <span>System Audit Logs</span>
            </button>
          </div>

          <div className="bg-slate-900 text-slate-300 p-4 rounded-3xl text-xs space-y-2 border border-slate-800 shadow-xs">
            <span className="font-bold text-white block">Operational Security</span>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              Organization isolation is enforced. Field responders only access their assignments. ResQ AI emergency citizen intake remains 100% open and unauthenticated.
            </p>
          </div>
        </aside>

        {/* Dynamic Admin View */}
        <main className="flex-1 min-w-0">
          {/* TAB 0: BEFORE-DISASTER PREPAREDNESS & RISK INTELLIGENCE */}
          {activeTab === 'before_disaster' && <BeforeDisasterSection />}

          {/* TAB 0.4: ANALYTICS & INTELLIGENCE (STEPS 19-21) */}
          {activeTab === 'analytics' && <AnalyticsIntelligenceSection />}

          {/* TAB 0.5: RECOVERY & RELIEF (STEPS 16-18) */}
          {activeTab === 'recovery_relief' && (
            <RecoveryReliefSection incidents={incidents} agencies={servicesList} />
          )}

          {/* TAB 1: EMERGENCY SERVICES (Requirements 6 & 7) */}
          {activeTab === 'services' && <AdminServicesTab />}

          {/* TAB 2: ALL RESPONDERS */}
          {activeTab === 'responders' && (
            <div className="space-y-6">
              <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-cyan-800 text-white flex items-center justify-center shadow-xs">
                    <Users className="w-4 h-4" />
                  </div>
                  <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">System-Wide Responders</h1>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Active personnel across all emergency services &bull; Normalized capabilities &amp; spatial location tracking
                </p>
              </div>

              {loadingResponders ? (
                <div className="py-16 text-center text-slate-400 text-sm animate-pulse">Loading all responders...</div>
              ) : (
                <div className="border border-slate-200 rounded-3xl bg-white overflow-hidden shadow-xs">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold text-[11px] uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-4">Responder</th>
                        <th className="py-3 px-4">Affiliated Service</th>
                        <th className="py-3 px-4">Capabilities</th>
                        <th className="py-3 px-4">Availability</th>
                        <th className="py-3 px-4">Location</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {allResponders.map((resp) => (
                        <tr key={resp.id} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4">
                            <span className="font-extrabold text-slate-900 block">{resp.name}</span>
                            <span className="text-[11px] text-slate-500">{resp.designation || resp.role}</span>
                            {resp.email && <span className="text-[10px] text-slate-400 font-mono block">{resp.email}</span>}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-700">
                            {resp.agency_name || 'Emergency Agency'}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex flex-wrap gap-1 max-w-xs">
                              {resp.capabilities && resp.capabilities.length > 0 ? (
                                resp.capabilities.map((c: string) => (
                                  <span key={c} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium">
                                    {c}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[10px] text-slate-400">None</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                resp.availability_status === 'AVAILABLE'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : 'bg-slate-200 text-slate-700'
                              }`}
                            >
                              {resp.availability_status}
                            </span>
                          </td>
                          <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                            {resp.latitude?.toFixed(4)}°N, {resp.longitude?.toFixed(4)}°E
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: REGIONAL INCIDENTS */}
          {activeTab === 'incidents' && (
            <div className="space-y-6">
              <PriorityIncident onSelectIncident={(id) => setInspectIncidentId(id)} />
              <IncidentList onSelectIncident={(id) => setInspectIncidentId(id)} />
            </div>
          )}

          {/* TAB 4: COMMUNITY HEROES */}
          {activeTab === 'contributors' && (
            <div className="space-y-6">
              <CommunityContributorsTab />
            </div>
          )}

          {/* TAB 5: REGIONAL GIS MAP */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <ResponseMap onSelectIncident={(id) => setInspectIncidentId(id)} />
            </div>
          )}

          {/* TAB 6: AUDIT LOGS */}
          {activeTab === 'audit' && (
            <div className="space-y-6">
              <ActivityTimeline />
            </div>
          )}

          {/* Incident Detail Drawer */}
          <IncidentDetail
            incident={inspectedIncident}
            onClose={() => setInspectIncidentId(null)}
          />

          {/* Notification & SMS Dispatch Modal */}
          <NotificationCenterModal
            isOpen={showNotifModal}
            onClose={() => {
              setShowNotifModal(false);
              fetchUnreadCount();
            }}
            title="Admin Command Center — Notifications & SMS Dispatches"
            onSelectIncident={(id) => {
              setActiveTab('incidents');
              setInspectIncidentId(id);
            }}
          />
        </main>
      </div>
    </div>
  );
};

export const AdminPage: React.FC = () => {
  return (
    <AgencyProvider>
      <AdminCommandCenterContent />
    </AgencyProvider>
  );
};
export default AdminPage;
