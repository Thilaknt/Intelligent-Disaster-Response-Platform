import React, { useState } from 'react';
import { Flame, Filter, ArrowUpDown, Search, MapPin, Clock, ShieldAlert, CheckCircle2, ChevronDown, ChevronUp, Map } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';
import { IncidentPriority, AgencyIncidentStatus } from '../../types/agency';
import { SingleIncidentMap } from './SingleIncidentMap';

interface IncidentListProps {
  onSelectIncident: (id: string) => void;
}

export const IncidentList: React.FC<IncidentListProps> = ({ onSelectIncident }) => {
  const { incidents } = useAgency();
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [expandedMapId, setExpandedMapId] = useState<string | null>(null);

  const filteredIncidents = incidents.filter((inc) => {
    const matchesSearch =
      inc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      inc.locationName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesPriority = priorityFilter === 'ALL' || inc.priority === priorityFilter;
    const matchesStatus = statusFilter === 'ALL' || inc.status === statusFilter;

    return matchesSearch && matchesPriority && matchesStatus;
  });

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-6">
      
      {/* Header & Filter Controls Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Active Incidents Directory
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Real-time emergency dispatch telemetry queue (Each card owns independent map context)
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Search Box */}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search ID, title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 pr-3 py-1.5 text-xs font-medium rounded-xl border border-slate-200 bg-slate-50 text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-cyan-500 w-44"
            />
          </div>

          {/* Priority Filter */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden"
          >
            <option value="ALL">Priority: All</option>
            <option value="P1">P1 Critical</option>
            <option value="P2">P2 High</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs font-semibold px-2.5 py-1.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-800 focus:outline-hidden"
          >
            <option value="ALL">Status: All</option>
            <option value="AWAITING_RESPONSE">Awaiting Response</option>
            <option value="ASSIGNED">Assigned</option>
            <option value="ACCEPTED">Accepted</option>
            <option value="EN_ROUTE">En Route</option>
            <option value="RESPONDING">Responding</option>
            <option value="RESOLVED">Resolved</option>
          </select>
        </div>
      </div>

      {/* Incidents Table / Cards List */}
      <div className="space-y-4">
        {filteredIncidents.length === 0 ? (
          <div className="py-12 px-4 text-center bg-slate-50 border border-dashed border-slate-300 rounded-3xl space-y-2.5">
            <div className="w-12 h-12 mx-auto rounded-2xl bg-slate-200/80 text-slate-500 flex items-center justify-center text-xl shadow-2xs">
              🚨
            </div>
            <h4 className="text-sm font-extrabold text-slate-800 tracking-wider font-mono">
              NO ACTIVE EMERGENCIES
            </h4>
            <p className="text-xs text-slate-500 max-w-sm mx-auto font-medium">
              New emergency reports will appear here in real time.
            </p>
          </div>
        ) : (
          filteredIncidents.map((inc) => {
            const isCritical = inc.priority === 'P1';
            const isMapVisible = expandedMapId !== inc.id;

            return (
              <div
                key={inc.id}
                className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs space-y-3 transition-all hover:border-cyan-400"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="space-y-1.5 cursor-pointer flex-1" onClick={() => onSelectIncident(inc.id)}>
                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2 py-0.5 text-[10px] font-mono font-extrabold rounded ${
                          isCritical
                            ? 'bg-red-100 text-red-700 border border-red-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {inc.priorityLabel}
                      </span>
                      <span className="font-mono font-bold text-xs text-slate-900">{inc.id}</span>
                      <span className="text-slate-300">•</span>
                      <h4 className="font-extrabold text-sm text-slate-900">{inc.title}</h4>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                      <span className="flex items-center gap-1 font-mono text-cyan-800">
                        <MapPin className="w-3.5 h-3.5 text-cyan-600" /> {inc.locationName} ({inc.latitude?.toFixed(4)}°N, {inc.longitude?.toFixed(4)}°E)
                      </span>
                      <span>•</span>
                      <span className="flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-slate-400" /> Reported {inc.reportedTimeAgo}
                      </span>
                    </div>

                    {inc.description && (
                      <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-100 font-sans leading-relaxed my-1">
                        <span className="font-bold text-slate-900">Narrative: </span>
                        {inc.description}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 font-medium pt-0.5">
                      <span>Reporter: <strong className="text-slate-700">{inc.reporterName || 'Anonymous Citizen'}</strong></span>
                      <span>•</span>
                      <span>Source: <strong className="text-slate-700">{inc.source || 'Citizen SOS'}</strong></span>
                    </div>

                    <div className="flex flex-wrap gap-1 pt-1">
                      {inc.requiredCapabilities.map((cap) => (
                        <span
                          key={cap}
                          className="px-2 py-0.5 text-[10px] font-semibold text-slate-700 bg-slate-100 rounded border border-slate-200"
                        >
                          {cap}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Status Badge & Actions */}
                  <div className="flex items-center justify-between md:flex-col md:items-end gap-2 shrink-0 border-t md:border-t-0 border-slate-100 pt-2 md:pt-0">
                    <span
                      className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border ${
                        inc.status === 'AWAITING_RESPONSE'
                          ? 'bg-red-50 text-red-700 border-red-200 animate-pulse'
                          : inc.status === 'EN_ROUTE' || inc.status === 'ACCEPTED'
                          ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                          : inc.status === 'RESPONDING'
                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                      }`}
                    >
                      {inc.status.replace('_', ' ')}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setExpandedMapId(expandedMapId === inc.id ? null : inc.id)}
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer"
                      >
                        <Map className="w-3 h-3 text-cyan-600" />
                        <span>{isMapVisible ? 'Hide Map' : 'Show Map'}</span>
                      </button>

                      <button
                        onClick={() => onSelectIncident(inc.id)}
                        className="text-xs font-bold text-cyan-700 hover:text-cyan-900 transition-colors cursor-pointer"
                      >
                        View Telemetry &gt;
                      </button>
                    </div>
                  </div>
                </div>

                {/* CITIZEN EVIDENCE & PHOTO SECTION (SCOPED STRICTLY TO THIS INCIDENT) */}
                <div className="pt-2 border-t border-slate-100 space-y-2">
                  <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
                    Citizen Evidence &amp; Media
                  </span>

                  {inc.evidence?.imageUrl ? (
                    <div className="rounded-2xl overflow-hidden border border-slate-200 bg-slate-950 p-2 shadow-xs space-y-1">
                      <div className="flex items-center justify-between px-2 py-0.5 text-[11px] text-slate-400 font-mono">
                        <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
                          📷 Verified Citizen Photo Evidence
                        </span>
                        <span className="text-[10px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono">
                          {inc.id} EVIDENCE
                        </span>
                      </div>
                      <div className="max-h-56 rounded-xl overflow-hidden bg-black flex items-center justify-center">
                        <img
                          src={inc.evidence.imageUrl}
                          alt={`Evidence for ${inc.id}`}
                          className="w-full h-auto max-h-56 object-contain"
                        />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-500 font-medium">
                      <span className="font-semibold text-slate-700">Evidence:</span>
                      <span className="text-slate-400 italic">No image attached</span>
                    </div>
                  )}
                </div>

                {/* Independent Incident Map Card Instance (SCOPED STRICTLY TO THIS INCIDENT'S ID & COORDINATES) */}
                {isMapVisible && (
                  <div className="pt-2">
                    <SingleIncidentMap
                      incidentId={inc.id}
                      latitude={inc.latitude}
                      longitude={inc.longitude}
                      title={inc.title}
                      locationName={inc.locationName}
                      priorityLabel={inc.priorityLabel}
                      assignedResponder={inc.assignedResponderId ? {
                        id: inc.assignedResponderId,
                        name: inc.assignedResponderName || 'Assigned Unit',
                        latitude: inc.latitude + 0.015,
                        longitude: inc.longitude + 0.015,
                        distance_km: inc.distanceKm || 1.8,
                      } : null}
                      heightClass="h-44"
                    />
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

    </div>
  );
};

