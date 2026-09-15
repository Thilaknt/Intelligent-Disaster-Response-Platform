import React from 'react';
import { Radio, ShieldCheck, AlertCircle } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';
import { VolunteerAvailability } from '../../types/volunteer';

export const AvailabilityControl: React.FC = () => {
  const { availability, setAvailability } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Availability & Readiness Control
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Toggle your availability to receive qualified volunteer requests
          </p>
        </div>

        <span
          className={`px-3 py-1 text-xs font-mono font-bold rounded-lg border ${
            availability === 'AVAILABLE'
              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
              : 'bg-slate-200 text-slate-700 border-slate-300'
          }`}
        >
          ● {availability}
        </span>
      </div>

      {/* Large Status Display */}
      <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-4">
        <div className="flex items-center justify-center gap-2">
          <span
            className={`w-3.5 h-3.5 rounded-full ${
              availability === 'AVAILABLE' ? 'bg-emerald-500 animate-ping' : 'bg-slate-400'
            }`}
          />
          <h4 className="text-2xl font-extrabold text-slate-900 font-mono">
            {availability === 'AVAILABLE' ? '● AVAILABLE' : '○ UNAVAILABLE'}
          </h4>
        </div>

        <p className="text-xs text-slate-600 max-w-md mx-auto">
          {availability === 'AVAILABLE'
            ? 'You may receive eligible assistance requests matching your verified qualifications.'
            : 'You will not receive new volunteer requests while set to unavailable.'}
        </p>

        {/* Toggle Button Pair */}
        <div className="flex justify-center gap-3 pt-2">
          <button
            onClick={() => setAvailability('AVAILABLE')}
            className={`px-6 py-2.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
              availability === 'AVAILABLE'
                ? 'bg-emerald-700 text-white shadow-md'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            SET AVAILABLE
          </button>

          <button
            onClick={() => setAvailability('UNAVAILABLE')}
            className={`px-6 py-2.5 rounded-xl font-extrabold text-xs transition-all cursor-pointer ${
              availability === 'UNAVAILABLE'
                ? 'bg-slate-800 text-white shadow-md'
                : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            SET UNAVAILABLE
          </button>
        </div>
      </div>

    </div>
  );
};
