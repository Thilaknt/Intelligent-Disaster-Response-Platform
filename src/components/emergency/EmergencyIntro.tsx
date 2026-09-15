import React from 'react';
import { ShieldAlert, AlertTriangle } from 'lucide-react';

export const EmergencyIntro: React.FC = () => {
  return (
    <div className="space-y-4 text-left">
      {/* Eyebrow */}
      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider text-red-700 bg-red-50 border border-red-200 shadow-2xs">
        <ShieldAlert className="w-3.5 h-3.5 text-red-600 animate-pulse" />
        EMERGENCY RESPONSE
      </div>

      {/* Headline */}
      <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight leading-tight">
        Tell us what happened.
      </h1>

      {/* Supporting Text */}
      <p className="text-base sm:text-lg text-slate-600 max-w-2xl font-normal leading-relaxed">
        Share the information you have. We'll turn it into a structured incident and help coordinate the appropriate response.
      </p>

      {/* Safety Disclaimer Note */}
      <div className="p-3.5 rounded-xl bg-amber-50/80 border border-amber-200/90 text-amber-900 text-xs font-medium flex items-start gap-2.5 max-w-2xl">
        <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>Safety Note:</strong> For immediate life-threatening emergencies, please also contact your local emergency authority hotline if available in your area.
        </span>
      </div>
    </div>
  );
};
