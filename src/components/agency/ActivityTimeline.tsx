import React from 'react';
import { Activity, Clock, ShieldCheck, Flame, Radio, UserCheck } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const ActivityTimeline: React.FC = () => {
  const { activities } = useAgency();

  const getEventIcon = (type: string) => {
    switch (type) {
      case 'request':
        return <Flame className="w-4 h-4 text-red-500" />;
      case 'responder':
        return <UserCheck className="w-4 h-4 text-cyan-600" />;
      case 'resolution':
        return <ShieldCheck className="w-4 h-4 text-emerald-600" />;
      default:
        return <Activity className="w-4 h-4 text-slate-500" />;
    }
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Operational Activity Audit Stream
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Chronological log of dispatch requests, status changes, and responder events
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {activities.length} EVENTS LOGGED
        </span>
      </div>

      {/* Activity Timeline List */}
      <div className="relative border-l-2 border-slate-200 ml-4 space-y-6 pl-6 py-2">
        {activities.map((act) => (
          <div key={act.id} className="relative group">
            {/* Timeline Circle */}
            <div className="absolute -left-[31px] top-0.5 w-6 h-6 rounded-full bg-white border-2 border-slate-300 flex items-center justify-center group-hover:border-cyan-500 transition-colors">
              {getEventIcon(act.type)}
            </div>

            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono font-bold text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded">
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
