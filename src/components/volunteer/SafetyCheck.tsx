import React, { useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckSquare, X } from 'lucide-react';
import { VolunteerIncident } from '../../types/volunteer';

interface SafetyCheckProps {
  incident: VolunteerIncident;
  onConfirm: () => void;
  onCancel: () => void;
}

export const SafetyCheck: React.FC<SafetyCheckProps> = ({
  incident,
  onConfirm,
  onCancel,
}) => {
  const [checkedRole, setCheckedRole] = useState(false);
  const [checkedSkills, setCheckedSkills] = useState(false);
  const [checkedTravel, setCheckedTravel] = useState(false);
  const [checkedCommand, setCheckedCommand] = useState(false);

  const allChecked = checkedRole && checkedSkills && checkedTravel && checkedCommand;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-2xl border border-slate-200">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <ShieldCheck className="w-5 h-5 text-amber-600" />
            </div>
            <div>
              <h3 className="text-lg font-extrabold text-slate-900">
                Before you respond
              </h3>
              <p className="text-xs text-slate-500 font-medium">
                Mandatory volunteer safety & operational acknowledgment
              </p>
            </div>
          </div>

          <button onClick={onCancel} className="text-slate-400 hover:text-slate-700">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Incident Summary */}
        <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs space-y-1">
          <span className="text-slate-500 font-semibold uppercase font-mono">TARGET ASSISTANCE REQUEST:</span>
          <h4 className="font-extrabold text-slate-900 text-sm">{incident.title} ({incident.id})</h4>
          <p className="text-slate-600 font-medium">{incident.locationName} • {incident.distanceKm} km away</p>
        </div>

        {/* Safety Checklist */}
        <div className="space-y-3 text-xs">
          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedRole}
              onChange={(e) => setCheckedRole(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-semibold">
              I understand my assigned role (First Aid & Shelter Evacuation Support).
            </span>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedSkills}
              onChange={(e) => setCheckedSkills(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-semibold">
              I possess the required verified skills (First Aid / Community Support).
            </span>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedTravel}
              onChange={(e) => setCheckedTravel(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-semibold">
              I can safely travel to the location without exposing myself to hazard zones.
            </span>
          </label>

          <label className="flex items-start gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
            <input
              type="checkbox"
              checked={checkedCommand}
              onChange={(e) => setCheckedCommand(e.target.checked)}
              className="mt-0.5 w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
            />
            <span className="text-slate-800 font-semibold">
              I understand that professional emergency responders remain in full operational command.
            </span>
          </label>
        </div>

        {/* Buttons */}
        <div className="flex items-center gap-3 pt-2">
          <button
            onClick={onCancel}
            className="w-1/3 py-3 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl transition-colors cursor-pointer"
          >
            DECLINE
          </button>

          <button
            onClick={onConfirm}
            disabled={!allChecked}
            className={`w-2/3 py-3 text-xs font-extrabold rounded-xl shadow-md transition-all cursor-pointer ${
              allChecked
                ? 'bg-emerald-700 hover:bg-emerald-800 text-white shadow-emerald-900/30'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            I CAN ASSIST
          </button>
        </div>

      </div>
    </div>
  );
};
