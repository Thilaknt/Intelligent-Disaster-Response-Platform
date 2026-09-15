import React from 'react';
import { Flame, ShieldCheck, Navigation, AlertTriangle, TrendingUp } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const OperationalSummary: React.FC = () => {
  const { incidents, responders, vehicles, resources } = useAgency();

  const activeCount = incidents.filter((i) => i.status !== 'RESOLVED').length;
  const availableUnitsCount = vehicles.filter((v) => v.status === 'Available').length + responders.filter((r) => r.status === 'Available').length;
  const respondingCount = incidents.filter((i) => i.status === 'EN_ROUTE' || i.status === 'RESPONDING' || i.status === 'ACCEPTED').length;
  const alertCount = resources.filter((r) => r.isLowStock).length + 1; // 1 low equipment + 1 capacity

  return (
    <div className="space-y-4">
      {/* Greeting Header */}
      <div>
        <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-950 tracking-tight">
          Good morning, response team.
        </h2>
        <p className="text-sm text-slate-600 font-medium">
          Here's your current operational picture across Sector 4.
        </p>
      </div>

      {/* 4 Contextual Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* Metric 1: Active Incidents */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
              ACTIVE INCIDENTS
            </span>
            <div className="p-2 rounded-xl bg-red-50 text-red-600 border border-red-100">
              <Flame className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              0{activeCount}
            </span>
            <span className="text-xs font-semibold text-red-600 flex items-center gap-0.5">
              <TrendingUp className="w-3 h-3" /> +1 in 30m
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal">
            Monitored by ResQ AI Triage engine
          </p>
        </div>

        {/* Metric 2: Available Units */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
              AVAILABLE UNITS
            </span>
            <div className="p-2 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-100">
              <ShieldCheck className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              0{availableUnitsCount}
            </span>
            <span className="text-xs font-semibold text-emerald-600">
              3 fire / 5 rescue
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal">
            Ready for instant dispatch
          </p>
        </div>

        {/* Metric 3: Responding */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
              RESPONDING
            </span>
            <div className="p-2 rounded-xl bg-cyan-50 text-cyan-700 border border-cyan-100">
              <Navigation className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              0{respondingCount}
            </span>
            <span className="text-xs font-semibold text-cyan-700">
              2 en route / 1 on scene
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal">
            Active GPS telemetry stream
          </p>
        </div>

        {/* Metric 4: Resource Alerts */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-2xs hover:shadow-xs transition-shadow space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold text-slate-500 uppercase tracking-wider">
              RESOURCE ALERTS
            </span>
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-100">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-slate-900 font-mono tracking-tight">
              0{alertCount}
            </span>
            <span className="text-xs font-semibold text-amber-600">
              1 equipment / 1 capacity
            </span>
          </div>
          <p className="text-[11px] text-slate-500 font-normal">
            Low stock threshold flags
          </p>
        </div>

      </div>
    </div>
  );
};
