import React from 'react';
import { MapPin, Compass, Navigation } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const OperatingArea: React.FC = () => {
  const { profile, operatingRadiusKm, setOperatingRadiusKm } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Operating Area & Response Radius
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Define your maximum travel radius for assistance opportunity filtering
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          RADIUS: {operatingRadiusKm} KM
        </span>
      </div>

      {/* Details Box */}
      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-slate-900 text-emerald-400">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
              REGISTERED OPERATING BASE
            </span>
            <h4 className="font-extrabold text-sm text-slate-900">
              {profile.operatingArea}
            </h4>
          </div>
        </div>

        {/* Radius Selector Buttons */}
        <div className="space-y-2 pt-2 border-t border-slate-200">
          <span className="text-xs font-bold text-slate-700 block">
            PREFERRED RESPONSE RADIUS:
          </span>
          <div className="flex items-center gap-3">
            {[5, 10, 25].map((r) => (
              <button
                key={r}
                onClick={() => setOperatingRadiusKm(r)}
                className={`px-4 py-2 text-xs font-mono font-bold rounded-xl border transition-all cursor-pointer ${
                  operatingRadiusKm === r
                    ? 'bg-emerald-700 text-white border-emerald-800 shadow-sm'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-100'
                }`}
              >
                {r} km Radius
              </button>
            ))}
          </div>
        </div>

        <p className="text-[11px] text-slate-500 font-mono pt-1">
          GIS FILTER ENGINE: POSTGIS RADIUS RANGE QUERY ENABLED
        </p>
      </div>

    </div>
  );
};
