import React, { useState, useEffect } from 'react';
import {
  Building2,
  Plus,
  Search,
  Filter,
  Shield,
  Users,
  Eye,
  Activity,
  CheckCircle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { AddServiceModal } from './AddServiceModal';
import { ServiceDetailModal } from './ServiceDetailModal';

export const AdminServicesTab: React.FC = () => {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');

  const [isAddServiceOpen, setIsAddServiceOpen] = useState(false);
  const [inspectAgencyId, setInspectAgencyId] = useState<string | null>(null);

  const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

  const fetchAgencies = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/agencies`);
      if (!res.ok) throw new Error('Failed to load agencies from backend');
      const data = await res.json();
      setAgencies(data);
    } catch (err: any) {
      setError(err.message || 'Error fetching emergency services');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgencies();
  }, []);

  const filteredAgencies = agencies.filter((a) => {
    const matchesSearch =
      a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      a.registration_id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (a.operating_region && a.operating_region.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'ALL' || a.agency_type === typeFilter;
    return matchesSearch && matchesType;
  });

  return (
    <div className="space-y-6">
      {/* Tab Header with Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-cyan-800 text-white flex items-center justify-center shadow-xs">
              <Building2 className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Registered Emergency Services</h1>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            System-wide organization registry populated dynamically from database &bull; Role &amp; Organization Isolation
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchAgencies}
            title="Refresh Services"
            className="p-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            onClick={() => setIsAddServiceOpen(true)}
            className="px-4 py-2.5 rounded-xl bg-cyan-700 hover:bg-cyan-800 text-white font-extrabold text-xs shadow-md transition-all cursor-pointer flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Add Emergency Service</span>
          </button>
        </div>
      </div>

      {/* Search and Filters Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search services by name, registration ID, or region..."
            className="w-full pl-10 pr-4 py-2.5 bg-white text-xs rounded-2xl border border-slate-200 focus:outline-hidden focus:border-cyan-700 shadow-xs"
          />
        </div>

        <div className="flex items-center gap-2 bg-white px-3.5 py-1.5 rounded-2xl border border-slate-200 shadow-xs">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs font-semibold text-slate-700 bg-transparent focus:outline-hidden cursor-pointer"
          >
            <option value="ALL">All Service Types</option>
            <option value="FIRE_RESCUE">Fire &amp; Rescue</option>
            <option value="AMBULANCE">Hospital / Ambulance</option>
            <option value="POLICE">Police</option>
            <option value="SEARCH_RESCUE">Search &amp; Rescue</option>
            <option value="RELIEF">Disaster Relief</option>
            <option value="VOLUNTEER">Volunteers</option>
          </select>
        </div>
      </div>

      {/* Content Stream */}
      {error && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
          <span>{error}</span>
        </div>
      )}

      {loading && agencies.length === 0 ? (
        <div className="py-16 text-center text-slate-400 text-sm font-medium animate-pulse">
          Retrieving registered services from PostgreSQL/database...
        </div>
      ) : filteredAgencies.length === 0 ? (
        <div className="py-16 text-center bg-white rounded-3xl border border-slate-200 text-slate-400 text-sm">
          No emergency services match the current filter.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredAgencies.map((agency) => (
            <div
              key={agency.id}
              className="bg-white border border-slate-200 rounded-3xl p-5 shadow-xs hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div className="space-y-3.5">
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 group-hover:text-cyan-800 transition-colors">
                      {agency.name}
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500 block">
                      {agency.registration_id}
                    </span>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                      agency.status === 'ACTIVE'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {agency.status}
                  </span>
                </div>

                {/* Attributes */}
                <div className="space-y-1.5 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Type:</span>
                    <span className="font-bold text-slate-800">{agency.agency_type.replace('_', ' ')}</span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Operational Status:</span>
                    <span className="flex items-center gap-1.5 font-bold text-slate-800">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          agency.operational_status === 'AVAILABLE'
                            ? 'bg-emerald-500'
                            : agency.operational_status === 'LIMITED'
                            ? 'bg-amber-500'
                            : agency.operational_status === 'BUSY'
                            ? 'bg-red-500'
                            : 'bg-slate-400'
                        }`}
                      />
                      <span>{agency.operational_status || 'AVAILABLE'}</span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Verification:</span>
                    <span
                      className={`font-bold px-2 py-0.5 rounded-full text-[10px] ${
                        agency.verification_status === 'VERIFIED'
                          ? 'bg-cyan-100 text-cyan-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {agency.verification_status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Responders:</span>
                    <span className="font-extrabold text-cyan-800 bg-cyan-50 px-2 py-0.5 rounded-md border border-cyan-200/60 font-mono">
                      {agency.responder_count ?? 0} active
                    </span>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-medium">Contact Number:</span>
                    <span className="font-mono font-bold text-slate-800 text-[11px] bg-slate-50 px-1.5 py-0.5 rounded border border-slate-200">
                      {agency.contact_phone || 'N/A'}
                    </span>
                  </div>

                  {agency.operating_region && (
                    <div className="flex items-center justify-between pt-1 text-[11px] text-slate-500">
                      <span>Region:</span>
                      <span className="font-medium text-slate-700 truncate max-w-[160px]">
                        {agency.operating_region}
                      </span>
                    </div>
                  )}
                </div>

                {/* Capabilities Badges */}
                {agency.capabilities && agency.capabilities.length > 0 && (
                  <div className="pt-1">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Capabilities:
                    </span>
                    <div className="flex flex-wrap gap-1">
                      {agency.capabilities.map((c: any) => (
                        <span
                          key={c.id || c.capability}
                          className="text-[10px] px-2 py-0.5 rounded bg-cyan-50 text-cyan-800 border border-cyan-100 font-medium"
                        >
                          {c.capability}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Action Button */}
              <div className="pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={() => setInspectAgencyId(agency.id)}
                  className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Service Modal */}
      <AddServiceModal
        isOpen={isAddServiceOpen}
        onClose={() => setIsAddServiceOpen(false)}
        onServiceCreated={() => fetchAgencies()}
      />

      {/* Service Detail Modal */}
      <ServiceDetailModal
        agencyId={inspectAgencyId}
        onClose={() => setInspectAgencyId(null)}
        onRefreshList={() => fetchAgencies()}
      />
    </div>
  );
};
