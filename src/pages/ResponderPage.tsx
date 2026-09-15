import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ShieldAlert,
  Radio,
  MapPin,
  CheckCircle2,
  Clock,
  AlertOctagon,
  LogOut,
  Navigation,
  Activity,
  Send,
  Building2,
  Shield,
  Phone,
  Bell,
  MessageSquare,
  AlertTriangle,
  ExternalLink,
  Check,
  X,
  ArrowRight,
  UserPlus,
} from 'lucide-react';
import { NotificationCenterModal } from '../components/notifications/NotificationCenterModal';
import { IncidentOutcomeModal } from '../components/agency/IncidentOutcomeModal';
import { RealtimeClient } from '../lib/api/websocket';

function calculateHaversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371.0;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export const ResponderPage: React.FC = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<any>(null);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [nearbyIncidents, setNearbyIncidents] = useState<any[]>([]);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [updatingLocation, setUpdatingLocation] = useState(false);
  const [outcomeModalAssignment, setOutcomeModalAssignment] = useState<any | null>(null);
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [declineModalAssignment, setDeclineModalAssignment] = useState<any | null>(null);
  const [declineReason, setDeclineReason] = useState('Unit unavailable');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
  const token = localStorage.getItem('resq_auth_token');

  const fetchProfileAndAssignments = async () => {
    setLoading(true);
    setError('');
    try {
      if (!token) {
        throw new Error('Authentication required. Please sign in.');
      }

      // 1. Fetch responder profile
      const profRes = await fetch(`${API_BASE}/responders/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!profRes.ok) {
        // Fallback: check localStorage user
        const stored = localStorage.getItem('resq_auth_user');
        if (stored) {
          const u = JSON.parse(stored);
          setProfile({
            name: u.name,
            role: 'Field Responder',
            designation: 'Certified Specialist',
            agency_name: u.agency_name || 'Emergency Services Command',
            availability_status: 'AVAILABLE',
            latitude: 12.9141,
            longitude: 74.8560,
            capabilities: ['FIRE_SUPPRESSION', 'SEARCH_RESCUE'],
          });
        } else {
          throw new Error('Responder profile not found. Please log in.');
        }
      } else {
        const profData = await profRes.json();
        setProfile(profData);

        // 2. Fetch assignments scoped to this responder
        const assignRes = await fetch(`${API_BASE}/assignments?responder_id=${profData.id}`);
        if (assignRes.ok) {
          const assignData = await assignRes.json();
          setAssignments(assignData);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Error loading responder portal');
    } finally {
      setLoading(false);
    }
  };

  const fetchNearbyIncidents = async (responderLat?: number, responderLng?: number) => {
    try {
      const lat = responderLat ?? profile?.latitude ?? 12.9141;
      const lng = responderLng ?? profile?.longitude ?? 74.8560;
      const maxRadius = profile?.operating_radius_km ?? 5.0;

      const res = await fetch(`${API_BASE}/incidents`);
      if (res.ok) {
        const data = await res.json();
        const withinRadius = data
          .filter((inc: any) => inc.status !== 'RESOLVED' && inc.status !== 'CLOSED')
          .map((inc: any) => {
            const dist = calculateHaversineDistanceKm(lat, lng, inc.latitude, inc.longitude);
            return { ...inc, computedDistanceKm: dist };
          })
          .filter((inc: any) => inc.computedDistanceKm <= maxRadius)
          .sort((a: any, b: any) => a.computedDistanceKm - b.computedDistanceKm);
        setNearbyIncidents(withinRadius);
      }
    } catch (err) {
      console.warn('Failed to fetch nearby incidents:', err);
    }
  };

  const fetchUnreadCount = async () => {
    try {
      const userId = profile?.user_id || profile?.id;
      const url = userId
        ? `${API_BASE}/notifications?recipient_user_id=${userId}&unread_only=true`
        : `${API_BASE}/notifications?unread_only=true`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setUnreadCount(data.length);
      }
    } catch {}
  };

  useEffect(() => {
    fetchProfileAndAssignments();
  }, []);

  useEffect(() => {
    if (profile) {
      fetchNearbyIncidents(profile.latitude, profile.longitude);
      fetchUnreadCount();
    }
  }, [profile?.id, profile?.latitude, profile?.longitude]);

  useEffect(() => {
    const client = new RealtimeClient({
      onIncidentCreated: () => {
        fetchNearbyIncidents();
        fetchUnreadCount();
      },
      onAssignmentEvent: () => {
        fetchProfileAndAssignments();
        fetchUnreadCount();
      },
    });
    client.connect();
    return () => client.disconnect();
  }, [profile]);

  const handleUpdateAvailability = async (newStatus: string) => {
    if (!profile?.id) return;
    try {
      const res = await fetch(`${API_BASE}/responders/${profile.id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ availability_status: newStatus }),
      });
      if (res.ok) {
        setProfile((prev: any) => ({ ...prev, availability_status: newStatus }));
        setStatusMsg(`Status updated to ${newStatus}`);
        setTimeout(() => setStatusMsg(''), 2000);
      }
    } catch (err: any) {
      setError('Failed to update status');
    }
  };

  const handleSimulateGPSMove = async () => {
    if (!profile?.id) return;
    setUpdatingLocation(true);
    // Simulate slight tactical move in coordinates
    const newLat = (profile.latitude || 12.9141) + (Math.random() - 0.5) * 0.005;
    const newLng = (profile.longitude || 74.8560) + (Math.random() - 0.5) * 0.005;

    try {
      const res = await fetch(`${API_BASE}/responders/${profile.id}/location`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          latitude: newLat,
          longitude: newLng,
          accuracy_meters: 5.0,
          source: 'GPS',
        }),
      });

      if (res.ok) {
        setProfile((prev: any) => ({
          ...prev,
          latitude: newLat,
          longitude: newLng,
          last_location_update: new Date().toISOString(),
        }));
        setStatusMsg(`GPS Coordinates Telemetry Synced`);
        setTimeout(() => setStatusMsg(''), 2000);
      }
    } catch (err) {
      setError('Failed to update GPS telemetry');
    } finally {
      setUpdatingLocation(false);
    }
  };

  const handleUpdateAssignmentStatus = async (assignmentId: string, newStatus: string, reason?: string) => {
    try {
      const userStr = localStorage.getItem('resq_auth_user');
      const u = userStr ? JSON.parse(userStr) : null;
      const res = await fetch(`${API_BASE}/assignments/${assignmentId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(u?.id ? { 'x-user-id': u.id } : {}),
        },
        body: JSON.stringify({
          status: newStatus,
          decline_reason: reason,
          actor_user_id: u?.id,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        setAssignments((prev) =>
          prev.map((a) => (a.id === assignmentId ? data : a))
        );
        if (newStatus === 'ACCEPTED' || newStatus === 'EN_ROUTE') {
          setProfile((p: any) => (p ? { ...p, availability_status: 'BUSY' } : p));
        } else if (newStatus === 'DECLINED' || newStatus === 'RESOLVED') {
          setProfile((p: any) => (p ? { ...p, availability_status: 'AVAILABLE' } : p));
        }
        setStatusMsg(`Dispatch updated to ${newStatus}`);
        setTimeout(() => setStatusMsg(''), 2000);
        fetchNearbyIncidents();
      } else {
        const err = await res.json().catch(() => ({}));
        setError(err.detail || 'Failed to update assignment status');
      }
    } catch (e: any) {
      setError(e.message || 'Failed to update assignment status');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('resq_auth_token');
    localStorage.removeItem('resq_auth_user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans">
      {/* Top Mobile/Desktop Header */}
      <header className="bg-slate-950/80 backdrop-blur-md border-b border-slate-800 sticky top-0 z-40 px-4 sm:px-6 py-3 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-cyan-700 text-white flex items-center justify-center shadow-xs">
              <Radio className="w-5 h-5 text-cyan-200 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-base text-white tracking-tight">ResQ AI</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-300 font-bold border border-cyan-800">
                  RESPONDER PORTAL
                </span>
              </div>
              <span className="text-[11px] text-slate-400 font-medium block">
                Field Operations &bull; Task Execution &bull; Telemetry &amp; Dispatch Grid
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowNotifModal(true)}
              className="relative p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer border border-slate-700 flex items-center justify-center"
              title="My Notifications & SMS Dispatches"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-red-600 text-white text-[9px] font-extrabold flex items-center justify-center animate-pulse">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              onClick={handleLogout}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 border border-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 space-y-6">
        {statusMsg && (
          <div className="p-3 rounded-2xl bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {error && (
          <div className="p-3 rounded-2xl bg-red-950/60 border border-red-800 text-red-300 text-xs font-semibold flex items-center gap-2">
            <AlertOctagon className="w-4 h-4 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="py-24 text-center text-slate-400 text-sm font-medium animate-pulse">
            Connecting to ResQ AI Responder Engine...
          </div>
        ) : profile ? (
          <>
            {/* Responder Identity Card */}
            <div className="bg-slate-950 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <h1 className="text-xl font-extrabold text-white">{profile.name}</h1>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-900/60 text-cyan-300 font-bold border border-cyan-800">
                      RESPONDER
                    </span>
                  </div>
                  <p className="text-xs text-cyan-400 font-semibold">{profile.designation || profile.role}</p>
                  <div className="flex items-center gap-1.5 text-xs text-slate-400 pt-1">
                    <Building2 className="w-3.5 h-3.5 text-slate-500" />
                    <span className="font-semibold text-slate-300">
                      {profile.agency_name || 'Emergency Response Agency'}
                    </span>
                  </div>
                </div>

                {/* Status Switcher */}
                <div className="space-y-1.5">
                  <label className="block text-[11px] uppercase font-bold tracking-wider text-slate-400">
                    My Tactical Availability
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {['AVAILABLE', 'EN_ROUTE', 'BUSY', 'OFFLINE'].map((st) => (
                      <button
                        key={st}
                        onClick={() => handleUpdateAvailability(st)}
                        className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                          profile.availability_status === st
                            ? st === 'AVAILABLE'
                              ? 'bg-emerald-600 border-emerald-500 text-white shadow-xs'
                              : st === 'EN_ROUTE'
                              ? 'bg-cyan-700 border-cyan-600 text-white shadow-xs'
                              : 'bg-amber-600 border-amber-500 text-white shadow-xs'
                            : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Coordinates and Location Bar */}
              <div className="p-3.5 rounded-2xl bg-slate-900/80 border border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-300 font-mono">
                  <MapPin className="w-4 h-4 text-cyan-400 shrink-0" />
                  <span>
                    {profile.latitude?.toFixed(4)}° N, {profile.longitude?.toFixed(4)}° E
                  </span>
                  <span className="text-[11px] text-slate-500 font-sans">
                    (Operating radius: {profile.operating_radius_km || 5.0} km)
                  </span>
                </div>

                <button
                  onClick={handleSimulateGPSMove}
                  disabled={updatingLocation}
                  className="px-3 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>{updatingLocation ? 'Syncing...' : 'Simulate GPS Update'}</span>
                </button>
              </div>

              {/* Capabilities */}
              <div className="pt-2">
                <label className="block text-[11px] uppercase font-bold tracking-wider text-slate-400 mb-1.5">
                  My Verified Capabilities
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {profile.capabilities && profile.capabilities.length > 0 ? (
                    profile.capabilities.map((cap: string) => (
                      <span
                        key={cap}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 text-cyan-300 border border-cyan-900/60 text-xs font-semibold"
                      >
                        {cap}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-500">General Emergency Response</span>
                  )}
                </div>
              </div>
            </div>

            {/* Nearby Active Emergencies Within Operating Radius (5.0 km) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Radio className="w-5 h-5 text-red-400 animate-pulse" />
                  <h2 className="text-base font-extrabold text-white">
                    Nearby Emergencies in Operating Radius ({profile.operating_radius_km || 5.0} km)
                  </h2>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300 font-bold border border-slate-700">
                  {nearbyIncidents.length} Detected in Vicinity
                </span>
              </div>

              {nearbyIncidents.length === 0 ? (
                <div className="p-6 rounded-3xl bg-slate-950 border border-slate-800 text-center space-y-1.5 shadow-xs">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400 mx-auto" />
                  <h3 className="text-xs font-bold text-white">No Critical Emergencies in Immediate Vicinity</h3>
                  <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
                    All clear within your {profile.operating_radius_km || 5.0} km operating radius. Cellular SMS and tactical dispatches will stream directly to your terminal.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3">
                  {nearbyIncidents.map((inc: any) => (
                    <div
                      key={inc.id}
                      className="bg-slate-950 border border-red-900/50 rounded-3xl p-4.5 space-y-3 shadow-md hover:border-red-700/70 transition-all"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800 font-bold uppercase">
                              {inc.incident_type} &bull; {inc.severity}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {inc.public_incident_id}
                            </span>
                          </div>
                          <h3 className="text-sm font-extrabold text-white">{inc.title}</h3>
                          <p className="text-xs text-slate-400 line-clamp-2">{inc.description}</p>
                        </div>

                        <div className="flex sm:flex-col items-end gap-1.5 shrink-0">
                          <span className="px-2.5 py-1 rounded-xl text-xs font-bold font-mono bg-indigo-950/80 text-indigo-300 border border-indigo-800/60 flex items-center gap-1 shadow-2xs">
                            <MapPin className="w-3 h-3 text-indigo-400" />
                            {inc.computedDistanceKm} km away
                          </span>
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-amber-950/60 text-amber-300 border border-amber-800/60 flex items-center gap-1">
                            <MessageSquare className="w-2.5 h-2.5 text-amber-400" />
                            Demo SMS queued
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                        <span className="text-slate-400 flex items-center gap-1 font-medium">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          {inc.location_name}
                        </span>

                        <button
                          onClick={() => handleUpdateAvailability('EN_ROUTE')}
                          className="px-3 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-bold text-xs transition-colors cursor-pointer flex items-center gap-1 shadow-xs"
                        >
                          <Send className="w-3 h-3" />
                          <span>Acknowledge &amp; Respond</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Assigned Emergency Tasks (Section 6) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Activity className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-base font-extrabold text-white">My Assigned Emergency Tasks</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">
                  {assignments.length} Active {assignments.length === 1 ? 'Task' : 'Tasks'}
                </span>
              </div>

              {assignments.length === 0 ? (
                <div className="p-8 rounded-3xl bg-slate-950 border border-slate-800 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <h3 className="text-sm font-bold text-white">No Pending Incident Assignments</h3>
                  <p className="text-xs text-slate-400 max-w-sm mx-auto">
                    You are currently available on standby. New dispatch notifications will stream directly to your terminal.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {assignments.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="bg-slate-950 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-md hover:border-slate-700 transition-colors"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-900 pb-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-red-950/80 text-red-300 border border-red-800 font-bold uppercase">
                              🚨 NEW DISPATCH
                            </span>
                            <span className="text-xs font-mono font-bold text-cyan-400">
                              {assignment.incident_public_id || `INCIDENT #${assignment.incident_id?.slice(0, 8)}`}
                            </span>
                            {assignment.incident_severity && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-bold">
                                {assignment.incident_severity}
                              </span>
                            )}
                          </div>
                          <h3 className="text-base font-extrabold text-white">
                            {assignment.incident_title || 'Emergency Incident'}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                              {assignment.incident_location || 'Incident Location'}
                            </span>
                            <span>&bull;</span>
                            <span className="font-mono text-cyan-300 font-bold">
                              {assignment.distance_km} km away
                            </span>
                            <span>&bull;</span>
                            <span className="text-slate-500 font-mono">
                              Assigned {new Date(assignment.assigned_at).toLocaleTimeString()}
                            </span>
                          </div>
                        </div>

                        <span
                          className={`text-xs px-3 py-1 rounded-full font-mono font-bold uppercase tracking-wider self-start ${
                            assignment.status === 'ACCEPTED'
                              ? 'bg-cyan-900/60 text-cyan-300 border border-cyan-800'
                              : assignment.status === 'EN_ROUTE'
                              ? 'bg-indigo-900/60 text-indigo-300 border border-indigo-800'
                              : assignment.status === 'ARRIVED'
                              ? 'bg-emerald-900/60 text-emerald-300 border border-emerald-800'
                              : assignment.status === 'RESPONDING'
                              ? 'bg-amber-900/60 text-amber-300 border border-amber-800'
                              : assignment.status === 'RESOLVED' || assignment.status === 'COMPLETED'
                              ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-800'
                              : assignment.status === 'DECLINED'
                              ? 'bg-slate-800 text-slate-400 border border-slate-700'
                              : 'bg-amber-950 text-amber-300 border border-amber-800 animate-pulse'
                          }`}
                        >
                          {assignment.status}
                        </span>
                      </div>

                      {/* Tactical Action Lifecycle Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <div className="text-xs text-slate-400 font-mono">
                          {assignment.status === 'ASSIGNED' || assignment.status === 'OFFERED' || assignment.status === 'PENDING' ? (
                            <span>Awaiting your immediate tactical response</span>
                          ) : assignment.status === 'ACCEPTED' ? (
                            <span className="text-cyan-400">Accepted. Prepare tactical unit for departure.</span>
                          ) : assignment.status === 'EN_ROUTE' ? (
                            <span className="text-indigo-400">En route to incident location. Drive safely.</span>
                          ) : assignment.status === 'ARRIVED' ? (
                            <span className="text-emerald-400">Arrived on scene. Assess perimeter.</span>
                          ) : assignment.status === 'RESPONDING' ? (
                            <span className="text-amber-400">Active response in progress.</span>
                          ) : assignment.status === 'DECLINED' ? (
                            <span className="text-slate-500">Declined: {assignment.decline_reason}</span>
                          ) : (
                            <span className="text-emerald-400">Response concluded.</span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {(assignment.status === 'ASSIGNED' || assignment.status === 'OFFERED' || assignment.status === 'PENDING') && (
                            <>
                              <button
                                onClick={() => handleUpdateAssignmentStatus(assignment.id, 'ACCEPTED')}
                                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                              >
                                <Check className="w-4 h-4" />
                                <span>ACCEPT DISPATCH</span>
                              </button>
                              <button
                                onClick={() => setDeclineModalAssignment(assignment)}
                                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold text-xs transition-colors cursor-pointer border border-slate-700"
                              >
                                DECLINE
                              </button>
                            </>
                          )}

                          {assignment.status === 'ACCEPTED' && (
                            <button
                              onClick={() => handleUpdateAssignmentStatus(assignment.id, 'EN_ROUTE')}
                              className="px-4 py-2 rounded-xl bg-cyan-700 hover:bg-cyan-600 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                            >
                              <ArrowRight className="w-4 h-4" />
                              <span>START RESPONSE (EN ROUTE)</span>
                            </button>
                          )}

                          {assignment.status === 'EN_ROUTE' && (
                            <button
                              onClick={() => handleUpdateAssignmentStatus(assignment.id, 'ARRIVED')}
                              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>MARK ARRIVED ON SCENE</span>
                            </button>
                          )}

                          {assignment.status === 'ARRIVED' && (
                            <button
                              onClick={() => handleUpdateAssignmentStatus(assignment.id, 'RESPONDING')}
                              className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                            >
                              <Activity className="w-4 h-4" />
                              <span>START ACTIVE RESPONSE</span>
                            </button>
                          )}

                          {assignment.status === 'RESPONDING' && (
                            <button
                              onClick={() => {
                                setOutcomeModalAssignment(assignment);
                                setShowOutcomeModal(true);
                              }}
                              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-extrabold text-xs transition-colors flex items-center gap-1.5 cursor-pointer shadow-md"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>COMPLETE &amp; RESOLVE INCIDENT</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        ) : null}

        {/* Decline Confirmation Modal */}
        {declineModalAssignment && (
          <div className="fixed inset-0 z-60 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 max-w-sm w-full space-y-4 shadow-2xl text-white">
              <h4 className="text-base font-extrabold text-white">
                Decline Dispatch Assignment?
              </h4>
              <p className="text-xs text-slate-400">
                Please select an operational reason for declining this emergency dispatch:
              </p>

              <select
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                className="w-full text-xs font-medium p-3 rounded-xl border border-slate-800 bg-slate-950 text-white focus:outline-hidden"
              >
                <option>Unit unavailable</option>
                <option>Insufficient equipment</option>
                <option>Outside operating capacity</option>
                <option>Assigned to higher priority P1</option>
              </select>

              <div className="flex gap-2 pt-2">
                <button
                  onClick={() => setDeclineModalAssignment(null)}
                  className="w-1/2 py-2.5 text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    handleUpdateAssignmentStatus(declineModalAssignment.id, 'DECLINED', declineReason);
                    setDeclineModalAssignment(null);
                  }}
                  className="w-1/2 py-2.5 text-xs font-bold bg-red-600 hover:bg-red-500 text-white rounded-xl shadow-md cursor-pointer"
                >
                  Confirm Decline
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Incident Outcome & Resolution Modal */}
        {showOutcomeModal && outcomeModalAssignment && (
          <IncidentOutcomeModal
            isOpen={showOutcomeModal}
            incidentId={outcomeModalAssignment.incident_public_id || outcomeModalAssignment.incident_id}
            incidentTitle={outcomeModalAssignment.incident_title || 'Emergency Incident'}
            onClose={() => {
              setShowOutcomeModal(false);
              setOutcomeModalAssignment(null);
            }}
            onOutcomeRecorded={() => {
              handleUpdateAssignmentStatus(outcomeModalAssignment.id, 'RESOLVED');
              setShowOutcomeModal(false);
              setOutcomeModalAssignment(null);
              fetchProfileAndAssignments();
            }}
          />
        )}

        {/* Notification Center Modal */}
        <NotificationCenterModal
          isOpen={showNotifModal}
          onClose={() => {
            setShowNotifModal(false);
            fetchUnreadCount();
          }}
          userId={profile?.user_id || profile?.id}
          title={`${profile?.name || 'Responder'} — Emergency Alerts & SMS Log`}
        />
      </main>
    </div>
  );
};
export default ResponderPage;
