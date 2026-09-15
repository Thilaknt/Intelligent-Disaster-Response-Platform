import React from 'react';
import { Bell, CheckCircle2 } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const VolunteerNotifications: React.FC = () => {
  const { notifications, markNotificationRead } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Volunteer Notifications & Telemetry Feed
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Informative alerts regarding skill matches, request intakes, and status updates
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {notifications.filter((n) => !n.isRead).length} UNREAD
        </span>
      </div>

      {/* Notifications List */}
      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => markNotificationRead(n.id)}
            className={`p-4 rounded-2xl border transition-all cursor-pointer space-y-1 ${
              n.isRead
                ? 'bg-slate-50 border-slate-200 text-slate-600'
                : 'bg-emerald-50/70 border-emerald-300 text-slate-900 shadow-2xs font-semibold'
            }`}
          >
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono font-bold text-emerald-800 uppercase tracking-wider">
                {n.title}
              </span>
              <span className="font-mono text-[11px] text-slate-400">{n.timestamp}</span>
            </div>

            <p className="text-xs leading-relaxed text-slate-800">
              {n.message}
            </p>
          </div>
        ))}
      </div>

    </div>
  );
};
