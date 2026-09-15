import React from 'react';
import { Award, ShieldCheck, Clock, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const VolunteerSkills: React.FC = () => {
  const { skills } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-xl font-extrabold text-slate-900 tracking-tight">
            Skills & Verification Registry
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            Certified qualifications dictate assistance eligibility
          </p>
        </div>

        <span className="text-xs font-mono font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
          {skills.filter((s) => s.status === 'VERIFIED').length} / {skills.length} VERIFIED
        </span>
      </div>

      {/* Safety Notice */}
      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          Safety Protocol: Pending skills do NOT unlock restricted incidents until formal verification is granted by EOC Command.
        </span>
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {skills.map((skill) => {
          const isVerified = skill.status === 'VERIFIED';

          return (
            <div
              key={skill.id}
              className={`p-5 rounded-2xl border transition-all space-y-3 shadow-2xs ${
                isVerified ? 'bg-slate-50 border-slate-200' : 'bg-slate-50/50 border-slate-200/80 opacity-85'
              }`}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className={`p-2.5 rounded-xl border ${
                    isVerified ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}>
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-slate-400 uppercase">
                      {skill.category}
                    </span>
                    <h4 className="font-extrabold text-sm text-slate-900">
                      {skill.name}
                    </h4>
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 text-[10px] font-mono font-bold rounded-full border flex items-center gap-1 ${
                    isVerified
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {isVerified ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <Clock className="w-3 h-3 text-amber-600" />}
                  {skill.status}
                </span>
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 font-mono">
                <span>ISSUER: {skill.issuer}</span>
                <span>VERIFIED: {skill.lastVerifiedDate}</span>
              </div>

            </div>
          );
        })}
      </div>

    </div>
  );
};
