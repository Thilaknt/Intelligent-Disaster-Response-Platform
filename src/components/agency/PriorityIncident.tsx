import React from 'react';
import { Flame, MapPin, Clock, ArrowRight, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';
import { SingleIncidentMap } from './SingleIncidentMap';

interface PriorityIncidentProps {
  onSelectIncident: (id: string) => void;
}

export const PriorityIncident: React.FC<PriorityIncidentProps> = ({ onSelectIncident }) => {
  const { incidents } = useAgency();

  // Find P1 Critical incident
  const priorityIncident = incidents.find((i) => i.priority === 'P1' && i.status !== 'RESOLVED') || incidents[0];

  if (!priorityIncident) return null;

  return (
    <div className="relative rounded-3xl bg-slate-900 text-white p-6 sm:p-8 border border-slate-800 shadow-xl overflow-hidden space-y-6">
      
      {/* Background Soft Pulse Overlay */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        
        <div className="space-y-4 max-w-2xl">
          
          {/* Header Badges */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 text-xs font-mono font-extrabold text-red-400 bg-red-950 border border-red-800 rounded-md flex items-center gap-1.5 shadow-sm">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping" />
              {priorityIncident.priorityLabel}
            </span>

            <span className="px-3 py-1 text-xs font-mono font-bold text-amber-300 bg-amber-950 border border-amber-800 rounded-md">
              STATUS: {priorityIncident.status.replace('_', ' ')}
            </span>
          </div>

          {/* Title & Narrative */}
          <div className="space-y-1">
            <h3 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              {priorityIncident.title}
            </h3>
            <p className="text-sm font-semibold text-red-300 italic">
              "{priorityIncident.description}"
            </p>
          </div>

          {/* Location & Time details */}
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 font-medium pt-1">
            <span className="flex items-center gap-1.5 font-mono text-cyan-300">
              <MapPin className="w-4 h-4 text-cyan-400" />
              {priorityIncident.locationName} ({priorityIncident.latitude?.toFixed(4)}°N, {priorityIncident.longitude?.toFixed(4)}°E)
            </span>

            <span className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-slate-400" />
              Reported {priorityIncident.reportedTimeAgo}
            </span>
          </div>

          {/* Required Resources List */}
          <div className="pt-2">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
              REQUIRED AGENCY CAPABILITIES:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {priorityIncident.requiredCapabilities.map((cap) => (
                <span
                  key={cap}
                  className="px-2.5 py-1 text-xs font-semibold text-cyan-200 bg-slate-800 border border-slate-700 rounded-md"
                >
                  {cap}
                </span>
              ))}
            </div>
          </div>

        </div>

        {/* Action Button */}
        <div className="w-full lg:w-auto flex flex-col items-stretch lg:items-end gap-3 shrink-0">
          <button
            onClick={() => onSelectIncident(priorityIncident.id)}
            className="w-full lg:w-auto px-6 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm rounded-xl shadow-lg shadow-red-600/30 transition-all flex items-center justify-center gap-2 cursor-pointer hover:-translate-y-0.5"
          >
            <span>Review Incident Dispatch</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>

      {/* Priority Incident Map Canvas */}
      <div className="relative z-10 pt-2 border-t border-slate-800">
        <SingleIncidentMap
          incidentId={priorityIncident.id}
          latitude={priorityIncident.latitude}
          longitude={priorityIncident.longitude}
          title={priorityIncident.title}
          locationName={priorityIncident.locationName}
          priorityLabel={priorityIncident.priorityLabel}
          assignedResponder={priorityIncident.assignedResponderId ? {
            id: priorityIncident.assignedResponderId,
            name: priorityIncident.assignedResponderName || 'Assigned Unit',
            latitude: priorityIncident.latitude + 0.012,
            longitude: priorityIncident.longitude + 0.012,
            distance_km: priorityIncident.distanceKm || 1.5,
          } : null}
          heightClass="h-48"
        />
      </div>

    </div>
  );
};

