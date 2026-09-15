import React from 'react';
import { Compass, MapPin, Users, AlertCircle, ShieldAlert, CheckCircle2, ShieldX } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';
import { isVolunteerEligible } from '../../lib/volunteerEligibility';

interface AssistanceOpportunitiesProps {
  onSelectIncident: (id: string) => void;
}

export const AssistanceOpportunities: React.FC<AssistanceOpportunitiesProps> = ({
  onSelectIncident,
}) => {
  const { incidents, profile, skills, availability } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Assistance opportunities near you
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Evaluated in real-time based on your verified skills and safety clearance
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          TIPTUR SECTOR ({profile.preferredRadiusKm} KM RADIUS)
        </span>
      </div>

      {/* Incident Opportunity Cards Grid */}
      <div className="space-y-4">
        {incidents.map((incident) => {
          const evalResult = isVolunteerEligible(profile, skills, availability, incident);
          const isEligible = evalResult.isEligible;
          const isCritical = incident.priority === 'P1';

          return (
            <div
              key={incident.id}
              className={`p-6 rounded-2xl border transition-all space-y-4 shadow-2xs ${
                isEligible
                  ? 'bg-white border-slate-200 hover:border-emerald-500'
                  : 'bg-slate-50/70 border-slate-200 opacity-90'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 text-[10px] font-mono font-extrabold rounded ${
                        isCritical
                          ? 'bg-red-100 text-red-700 border border-red-200'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {incident.priorityLabel}
                    </span>
                    <span className="font-mono font-bold text-xs text-slate-900">{incident.id}</span>
                    <span className="text-slate-300">•</span>
                    <h4 className="font-extrabold text-base text-slate-900">{incident.title}</h4>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {incident.locationName} ({incident.distanceKm} km away)
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-slate-400" /> {incident.peopleAffectedCount} people requiring aid
                    </span>
                  </div>
                </div>

                {/* Eligibility Badge */}
                <div>
                  {isEligible ? (
                    <span className="px-3 py-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" /> YOU ARE ELIGIBLE
                    </span>
                  ) : (
                    <span className="px-3 py-1.5 text-xs font-mono font-bold text-slate-700 bg-slate-200 border border-slate-300 rounded-xl flex items-center gap-1.5">
                      <ShieldX className="w-4 h-4 text-slate-500" /> NOT ELIGIBLE
                    </span>
                  )}
                </div>
              </div>

              {/* Required Skills & Ineligibility Reason */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block mb-1">
                    REQUIRED SKILLS:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {incident.requiredSkills.map((req) => (
                      <span
                        key={req}
                        className="px-2 py-0.5 text-[10px] font-semibold text-slate-700 bg-white border border-slate-200 rounded"
                      >
                        {req}
                      </span>
                    ))}
                  </div>
                </div>

                {!isEligible && (
                  <div className="text-right text-[11px] font-mono text-red-700 font-bold bg-red-50 px-2.5 py-1 rounded border border-red-200">
                    REASON: {evalResult.reason}
                  </div>
                )}
              </div>

              {/* Bottom Action CTA */}
              <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                <p className="text-xs text-slate-600 line-clamp-1 max-w-xl font-mono">
                  "{incident.description}"
                </p>

                {isEligible ? (
                  <button
                    onClick={() => onSelectIncident(incident.id)}
                    className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-xl shadow-xs transition-colors cursor-pointer shrink-0"
                  >
                    VIEW REQUEST &gt;
                  </button>
                ) : (
                  <button
                    disabled
                    className="px-4 py-2 bg-slate-200 text-slate-400 font-bold text-xs rounded-xl cursor-not-allowed shrink-0"
                  >
                    RESTRICTED TO PROFESSIONALS
                  </button>
                )}
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
