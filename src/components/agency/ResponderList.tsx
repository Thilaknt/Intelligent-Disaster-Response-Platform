import React from 'react';
import { Users, Phone, ShieldCheck, UserCheck, CheckCircle2, UserX } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const ResponderList: React.FC = () => {
  const { responders, toggleResponderStatus } = useAgency();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Response Team Roster
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Active certified personnel and operational availability
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {responders.filter((r) => r.status === 'Available').length} / {responders.length} AVAILABLE
        </span>
      </div>

      {/* Responders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {responders.map((responder) => {
          const isAvailable = responder.status === 'Available';
          const isEnRoute = responder.status === 'En Route' || responder.status === 'On Scene';

          return (
            <div
              key={responder.id}
              className="p-5 rounded-2xl bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all flex flex-col justify-between space-y-4 shadow-2xs"
            >
              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                      {responder.name.split(' ').map((n) => n[0]).join('')}
                    </div>
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">
                        {responder.name}
                      </h4>
                      <span className="text-xs font-semibold text-cyan-800">
                        {responder.role}
                      </span>
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border ${
                      isAvailable
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : isEnRoute
                        ? 'bg-cyan-50 text-cyan-800 border-cyan-200'
                        : 'bg-slate-200 text-slate-600 border-slate-300'
                    }`}
                  >
                    {responder.status}
                  </span>
                </div>

                {/* Skill Set Chips */}
                <div className="space-y-1">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                    CERTIFIED SKILLS:
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {responder.skillSet.map((skill) => (
                      <span
                        key={skill}
                        className="px-2 py-0.5 text-[10px] font-semibold text-slate-700 bg-white border border-slate-200 rounded"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Assignment if present */}
                {responder.currentAssignment && (
                  <div className="mt-3 p-2 rounded-lg bg-amber-50 border border-amber-200 text-[11px] font-mono text-amber-900 font-semibold">
                    ASSIGNMENT: {responder.currentAssignment}
                  </div>
                )}
              </div>

              {/* Bottom Actions */}
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="flex items-center gap-1 text-slate-500 font-mono text-[11px]">
                  <Phone className="w-3 h-3" /> {responder.phone}
                </span>

                <button
                  onClick={() => toggleResponderStatus(responder.id)}
                  className={`px-3 py-1 rounded-lg font-bold text-[11px] transition-colors cursor-pointer ${
                    isAvailable
                      ? 'bg-slate-200 hover:bg-slate-300 text-slate-700'
                      : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                  }`}
                >
                  {isAvailable ? 'Set Off Duty' : 'Set Available'}
                </button>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
