import React from 'react';
import { ShieldCheck, AlertTriangle, Radio, ShieldAlert, CheckCircle2 } from 'lucide-react';

export const SafetyCenter: React.FC = () => {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Your safety comes first.
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Core operational safety protocols for community response volunteers
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5" /> SAFETY MANDATE
        </span>
      </div>

      {/* Guidelines Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>PROFESSIONAL COMMAND</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Follow instructions from authorized emergency personnel at all times. Professional commanders maintain total operational authority on scene.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-amber-50/80 border border-amber-200 space-y-2">
          <div className="flex items-center gap-2 text-amber-950 font-extrabold text-sm">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>DO NOT ENTER RESTRICTED AREAS</span>
          </div>
          <p className="text-xs text-amber-900 leading-relaxed">
            Do not enter active structure fires, chemical leak zones, structural collapse sites, or high-risk hazard zones unless explicitly trained and authorized by EOC.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
          <div className="flex items-center gap-2 text-slate-900 font-extrabold text-sm">
            <Radio className="w-4 h-4 text-emerald-600" />
            <span>KEEP YOUR STATUS CURRENT</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Continuously update your availability and assignment status as you progress so dispatch coordinators maintain accurate spatial awareness.
          </p>
        </div>

        <div className="p-5 rounded-2xl bg-red-50/80 border border-red-200 space-y-2">
          <div className="flex items-center gap-2 text-red-950 font-extrabold text-sm">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>EMERGENCY ESCALATION</span>
          </div>
          <p className="text-xs text-red-900 leading-relaxed">
            For immediate personal danger or uncontained hazards, immediately stop your assignment, retreat to safety, and notify local emergency services.
          </p>
        </div>

      </div>

    </div>
  );
};
