import React from 'react';
import { HeartHandshake, ShieldCheck, Radio, CheckCircle2, ArrowRight } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

interface VolunteerOverviewProps {
  onGoToAssistance: () => void;
  onGoToActiveAssignment: () => void;
}

export const VolunteerOverview: React.FC<VolunteerOverviewProps> = ({
  onGoToAssistance,
  onGoToActiveAssignment,
}) => {
  const { availability, profile, activeAssignment, skills } = useVolunteer();

  const verifiedSkillsCount = skills.filter((s) => s.status === 'VERIFIED').length;

  return (
    <div className="space-y-6">
      
      {/* SECTION 1: WELCOME BANNER */}
      <div className="p-6 sm:p-8 rounded-3xl bg-slate-900 text-white shadow-xl space-y-6 relative overflow-hidden">
        
        <div className="relative z-10 space-y-3 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 text-xs font-mono font-bold text-emerald-400 bg-emerald-950 border border-emerald-800 rounded-full flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" /> IDENTITY VERIFIED
            </span>
            <span className="text-xs font-mono text-slate-400">ID: {profile.id}</span>
          </div>

          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white">
            Help where you're qualified.
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            Your verified skills and availability determine which response opportunities you can safely support alongside professional emergency teams.
          </p>
        </div>

        {/* Quick Status KPI Summary Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800 relative z-10 text-xs">
          
          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400 font-medium block">CURRENT AVAILABILITY</span>
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${availability === 'AVAILABLE' ? 'bg-emerald-400 animate-ping' : 'bg-slate-500'}`} />
              <span className="font-extrabold text-sm text-white font-mono">{availability}</span>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400 font-medium block">VERIFIED SKILLS</span>
            <span className="font-extrabold text-sm text-emerald-400 font-mono">
              {verifiedSkillsCount} Verified Certifications
            </span>
          </div>

          <div className="p-3.5 rounded-2xl bg-slate-950 border border-slate-800 space-y-1">
            <span className="text-slate-400 font-medium block">ELIGIBILITY REACH</span>
            <span className="font-extrabold text-sm text-cyan-300 font-mono">
              3 Assistance Categories ({profile.preferredRadiusKm} km)
            </span>
          </div>

        </div>

      </div>

      {/* ACTIVE ASSIGNMENT BANNER IF PRESENT (SECTION 8 PROMINENCE) */}
      {activeAssignment && (
        <div className="p-6 rounded-3xl bg-emerald-950 border-2 border-emerald-500 text-white shadow-xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 text-[10px] font-mono font-extrabold text-emerald-300 bg-emerald-900 border border-emerald-700 rounded uppercase">
                ACTIVE ASSIGNMENT • {activeAssignment.status.replace('_', ' ')}
              </span>
              <span className="text-xs font-mono text-emerald-400">{activeAssignment.assignmentId}</span>
            </div>

            <h3 className="text-lg font-extrabold text-white">
              {activeAssignment.incidentTitle}
            </h3>

            <p className="text-xs text-emerald-200">
              Role: <strong>{activeAssignment.role}</strong> • Location: <strong>{activeAssignment.locationName}</strong>
            </p>
          </div>

          <button
            onClick={onGoToActiveAssignment}
            className="w-full sm:w-auto px-5 py-3 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs rounded-xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <span>Open Active Tracker</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* QUICK ACTIONS ROW */}
      <div className="flex items-center justify-between bg-white p-6 rounded-3xl border border-slate-200 shadow-md">
        <div>
          <h4 className="text-base font-extrabold text-slate-900">
            Assistance Opportunities Near You
          </h4>
          <p className="text-xs text-slate-500 font-medium">
            Review incidents matching your verified qualifications in Tiptur
          </p>
        </div>

        <button
          onClick={onGoToAssistance}
          className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center gap-2 cursor-pointer"
        >
          <span>View Opportunities</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};
