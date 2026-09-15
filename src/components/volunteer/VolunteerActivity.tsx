import React from 'react';
import { Clock, Activity, ShieldCheck, HeartHandshake, UserCheck } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const VolunteerActivity: React.FC = () => {
  const { activities } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Volunteer Activity Audit Stream
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Chronological audit event stream of availability changes, accepted tasks, and stage completions
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {activities.length} EVENTS LOGGED
        </span>
      </div>

      {/* Activity Stream List */}
      <div className="relative border-l-2 border-slate-200 ml-4 space-y-6 pl-6 py-2">
        {activities.map((act) => (
          <div key={act.id} className="relative group">
            {/* Timeline Circle */}
            <div className="absolute -left-[31px] top-0.5 w-6 h-6 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center group-hover:border-emerald-500 transition-colors">
              <Activity className="w-3.5 h-3.5 text-emerald-600" />
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                  {act.timestamp}
                </span>
                {act.incidentId && (
                  <span className="font-mono text-slate-500 font-semibold">
                    INCIDENT: {act.incidentId}
                  </span>
                )}
              </div>

              <p className="text-xs font-semibold text-slate-800">
                {act.eventText}
              </p>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
