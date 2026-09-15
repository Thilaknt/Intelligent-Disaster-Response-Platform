import React, { useState, useEffect } from 'react';
import {
  X,
  Building2,
  Shield,
  ShieldCheck,
  ShieldAlert,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Users,
  Activity,
  Plus,
  CheckCircle2,
  AlertTriangle,
  UserCheck,
  PowerOff,
  RefreshCw,
} from 'lucide-react';
import { AddResponderModal } from './AddResponderModal';

interface ServiceDetailModalProps {
  agencyId: string | null;
  onClose: () => void;
  onRefreshList: () => void;
}

export const ServiceDetailModal: React.FC<ServiceDetailModalProps> = ({
  agencyId,
  onClose,
  onRefreshList,
}) => {
  const [detail, setDetail] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddResponderOpen, setIsAddResponderOpen] = useState(false);
  const [actionSuccess, setActionSuccess] = useState('');

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const fetchDetail = async () => {
    if (!agencyId) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/agencies/${agencyId}`);
      if (!res.ok) throw new Error('Failed to load agency details');
      const data = await res.json();
      setDetail(data);
    } catch (err: any) {
      setError(err.message || 'Error loading agency details');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [agencyId]);

  if (!agencyId) return null;

  const handleToggleAgencyStatus = async () => {
    if (!detail) return;
    const newStatus = detail.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      const res = await fetch(`${API_BASE}/agencies/${detail.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update status');
      setActionSuccess(`Service status updated to ${newStatus}`);
      fetchDetail();
      onRefreshList();
      setTimeout(() => setActionSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Error updating status');
    }
  };

  const handleToggleAgencyVerification = async () => {
    if (!detail) return;
    const newVer = detail.verification_status === 'VERIFIED' ? 'SUSPENDED' : 'VERIFIED';
    try {
      const res = await fetch(`${API_BASE}/agencies/${detail.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verification_status: newVer }),
      });
      if (!res.ok) throw new Error('Failed to update verification');
      setActionSuccess(`Service verification updated to ${newVer}`);
      fetchDetail();
      onRefreshList();
      setTimeout(() => setActionSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Error updating verification');
    }
  };

  const handleToggleResponderVerification = async (responderId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'VERIFIED' ? 'SUSPENDED' : 'VERIFIED';
    try {
      const res = await fetch(`${API_BASE}/responders/${responderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verification_status: newStatus }),
      });
      if (!res.ok) throw new Error('Failed to update responder verification');
      setActionSuccess(`Responder verification updated to ${newStatus}`);
      fetchDetail();
      setTimeout(() => setActionSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Error updating responder');
    }
  };

  const handleToggleResponderAvailability = async (responderId: string, currentAvail: string) => {
    const newAvail = currentAvail === 'AVAILABLE' ? 'OFFLINE' : 'AVAILABLE';
    try {
      const res = await fetch(`${API_BASE}/responders/${responderId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ availability_status: newAvail }),
      });
      if (!res.ok) throw new Error('Failed to update availability');
      setActionSuccess(`Responder availability updated to ${newAvail}`);
      fetchDetail();
      setTimeout(() => setActionSuccess(''), 2500);
    } catch (err: any) {
      setError(err.message || 'Error updating availability');
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
        <div className="bg-white border border-slate-200 rounded-3xl shadow-2xl max-w-4xl w-full max-h-[92vh] overflow-hidden flex flex-col">
          {/* Topbar */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-800 text-white flex items-center justify-center shadow-xs">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-extrabold text-slate-900">{detail?.name || 'Loading Service...'}</h2>
                  {detail?.is_demo && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-100 text-cyan-800 font-bold">
                      DEMO / SIMULATED
                    </span>
                  )}
                </div>
                <span className="text-xs text-slate-500 font-mono">
                  {detail?.registration_id} &bull; {detail?.agency_type}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={fetchDetail}
                title="Refresh Details"
                className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 rounded-xl transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Body */}
          <div className="p-6 overflow-y-auto space-y-6">
            {actionSuccess && (
              <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>{actionSuccess}</span>
              </div>
            )}

            {error && (
              <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span>{error}</span>
              </div>
            )}

            {loading && !detail ? (
              <div className="py-12 text-center text-slate-400 text-sm animate-pulse">Loading service profile...</div>
            ) : detail ? (
              <>
                {/* 1. Service Information */}
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                      Service Organization Information
                    </h3>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          detail.status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {detail.status}
                      </span>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-bold ${
                          detail.verification_status === 'VERIFIED'
                            ? 'bg-cyan-100 text-cyan-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {detail.verification_status}
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-slate-700 leading-relaxed">{detail.description || 'No description provided.'}</p>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 pt-2 text-xs">
                    <div className="flex items-center gap-2 text-slate-600">
                      <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{detail.contact_phone || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Mail className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{detail.contact_email || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{detail.operating_region || 'N/A'}</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-600">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span>{new Date(detail.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>

                  {/* Admin Quick Actions */}
                  <div className="flex flex-wrap gap-2 pt-3 border-t border-slate-200/70">
                    <button
                      onClick={handleToggleAgencyStatus}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                        detail.status === 'ACTIVE'
                          ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      <PowerOff className="w-3.5 h-3.5" />
                      <span>{detail.status === 'ACTIVE' ? 'Deactivate Service' : 'Activate Service'}</span>
                    </button>

                    <button
                      onClick={handleToggleAgencyVerification}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer flex items-center gap-1.5 ${
                        detail.verification_status === 'VERIFIED'
                          ? 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200'
                          : 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100 border border-cyan-200'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{detail.verification_status === 'VERIFIED' ? 'Suspend Verification' : 'Verify Service'}</span>
                    </button>
                  </div>
                </div>

                {/* 2. Operational Capabilities */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Operational Capabilities
                  </h3>
                  <div className="flex flex-wrap gap-1.5">
                    {detail.capabilities && detail.capabilities.length > 0 ? (
                      detail.capabilities.map((c: any) => (
                        <span
                          key={c.id || c.capability}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs font-semibold"
                        >
                          {c.capability}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-slate-400 italic">No capabilities recorded</span>
                    )}
                  </div>
                </div>

                {/* 3. Operational Activity Metrics */}
                <div className="space-y-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                    Operational Activity
                  </h3>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-center">
                      <span className="block text-xl font-extrabold text-slate-900">
                        {detail.operational_activity?.assigned_incidents ?? 0}
                      </span>
                      <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                        Assigned Incidents
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-cyan-50/50 border border-cyan-200 text-center">
                      <span className="block text-xl font-extrabold text-cyan-800">
                        {detail.operational_activity?.active_assignments ?? 0}
                      </span>
                      <span className="text-[11px] font-bold text-cyan-700 uppercase tracking-wider">
                        Active Assignments
                      </span>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-emerald-50/50 border border-emerald-200 text-center">
                      <span className="block text-xl font-extrabold text-emerald-800">
                        {detail.operational_activity?.completed_assignments ?? 0}
                      </span>
                      <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                        Completed Incidents
                      </span>
                    </div>
                  </div>
                </div>

                {/* 4. Registered Responders */}
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-slate-500" />
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                        Registered Responders ({detail.responders?.length || 0})
                      </h3>
                    </div>
                    <button
                      onClick={() => setIsAddResponderOpen(true)}
                      className="px-3 py-1.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer flex items-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Responder</span>
                    </button>
                  </div>

                  {detail.responders && detail.responders.length > 0 ? (
                    <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold text-[11px] uppercase tracking-wider">
                          <tr>
                            <th className="py-3 px-4">Responder &amp; Designation</th>
                            <th className="py-3 px-4">Capabilities</th>
                            <th className="py-3 px-4">Status &amp; Availability</th>
                            <th className="py-3 px-4">Current Location</th>
                            <th className="py-3 px-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {detail.responders.map((resp: any) => (
                            <tr key={resp.id} className="hover:bg-slate-50/80 transition-colors">
                              <td className="py-3 px-4">
                                <span className="font-extrabold text-slate-900 block">{resp.name}</span>
                                <span className="text-[11px] text-slate-500 font-medium">{resp.designation || resp.role}</span>
                                {resp.email && <span className="text-[10px] text-slate-400 font-mono block">{resp.email}</span>}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex flex-wrap gap-1 max-w-xs">
                                  {resp.capabilities && resp.capabilities.length > 0 ? (
                                    resp.capabilities.map((c: string) => (
                                      <span
                                        key={c}
                                        className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 font-medium"
                                      >
                                        {c}
                                      </span>
                                    ))
                                  ) : (
                                    <span className="text-[10px] text-slate-400">None</span>
                                  )}
                                </div>
                              </td>
                              <td className="py-3 px-4">
                                <div className="space-y-1">
                                  <span
                                    className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-bold ${
                                      resp.availability_status === 'AVAILABLE'
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-slate-200 text-slate-700'
                                    }`}
                                  >
                                    {resp.availability_status}
                                  </span>
                                  <span
                                    className={`inline-block text-[10px] px-2 py-0.5 rounded-full font-bold ml-1 ${
                                      resp.verification_status === 'VERIFIED'
                                        ? 'bg-cyan-100 text-cyan-800'
                                        : 'bg-amber-100 text-amber-800'
                                    }`}
                                  >
                                    {resp.verification_status}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono text-[11px] text-slate-600">
                                <div>
                                  {resp.latitude?.toFixed(4)}°N, {resp.longitude?.toFixed(4)}°E
                                </div>
                                <span className="text-[10px] text-slate-400 block font-sans">
                                  Radius: {resp.operating_radius_km} km
                                </span>
                              </td>
                              <td className="py-3 px-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  <button
                                    onClick={() => handleToggleResponderAvailability(resp.id, resp.availability_status)}
                                    title="Toggle Availability"
                                    className="px-2 py-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-semibold text-slate-700 transition-colors cursor-pointer"
                                  >
                                    {resp.availability_status === 'AVAILABLE' ? 'Set Offline' : 'Set Avail'}
                                  </button>
                                  <button
                                    onClick={() => handleToggleResponderVerification(resp.id, resp.verification_status)}
                                    title="Toggle Verification"
                                    className={`px-2 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                                      resp.verification_status === 'VERIFIED'
                                        ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                                        : 'border-cyan-200 bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
                                    }`}
                                  >
                                    {resp.verification_status === 'VERIFIED' ? 'Suspend' : 'Verify'}
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="py-8 text-center bg-slate-50 rounded-2xl border border-slate-200 text-slate-400 text-xs">
                      No responders registered under this service yet. Click "Add Responder" above.
                    </div>
                  )}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </div>

      {/* Add Responder Modal Sub-dialog */}
      <AddResponderModal
        isOpen={isAddResponderOpen}
        agencyId={detail?.id || ''}
        agencyName={detail?.name || ''}
        onClose={() => setIsAddResponderOpen(false)}
        onResponderAdded={() => {
          fetchDetail();
          onRefreshList();
          setActionSuccess('New responder registered successfully');
          setTimeout(() => setActionSuccess(''), 2500);
        }}
      />
    </>
  );
};
