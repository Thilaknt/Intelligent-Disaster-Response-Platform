import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Users, ShieldCheck, CheckCircle2, AlertTriangle, ArrowRight } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';
import { VolunteerIncident } from '../../types/volunteer';
import { SafetyCheck } from './SafetyCheck';

interface AssistanceDetailProps {
  incident: VolunteerIncident | null;
  onClose: () => void;
}

export const AssistanceDetail: React.FC<AssistanceDetailProps> = ({
  incident,
  onClose,
}) => {
  const { acceptAssignment } = useVolunteer();
  const [showSafetyCheck, setShowSafetyCheck] = useState(false);

  if (!incident) return null;

  const handleSafetyConfirm = () => {
    acceptAssignment(incident.id, 'First Aid & Shelter Support');
    setShowSafetyCheck(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-950/70 backdrop-blur-xs">
      <motion.div
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ duration: 0.3, ease: 'easeOut' }}
        className="w-full max-w-lg bg-white h-full overflow-y-auto shadow-2xl p-6 sm:p-8 flex flex-col justify-between"
      >
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 text-xs font-mono font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded">
                {incident.priorityLabel}
              </span>
              <span className="font-mono font-bold text-sm text-slate-900">{incident.id}</span>
            </div>

            <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700">
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Title & Location */}
          <div className="space-y-2">
            <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
              {incident.title}
            </h2>
            <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-medium">
              <span className="flex items-center gap-1">
                <MapPin className="w-4 h-4 text-emerald-600" /> {incident.locationName} ({incident.distanceKm} km away)
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Users className="w-4 h-4 text-slate-400" /> {incident.peopleAffectedCount} people affected
              </span>
            </div>
          </div>

          {/* Incident Description */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1 text-xs">
            <span className="font-bold text-slate-700 block">SITUATIONAL SUMMARY:</span>
            <p className="text-slate-800 leading-relaxed font-mono italic">
              "{incident.description}"
            </p>
          </div>

          {/* Operational Context */}
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-medium block">Current Response:</span>
              <span className="font-bold text-slate-900 font-mono">
                {incident.activeUnitsCount} Emergency Units on Scene
              </span>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1">
              <span className="text-slate-500 font-medium block">Assistance Needed:</span>
              <span className="font-bold text-emerald-700 font-mono">
                {incident.requiredSkills.join(', ')}
              </span>
            </div>
          </div>

          {/* WHY YOU WERE MATCHED (SECTION 5) */}
          <div className="p-5 rounded-2xl bg-slate-900 text-white space-y-4 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-widest flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                WHY YOU WERE MATCHED
              </span>
              <span className="text-xs font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-800">
                100% QUALIFIED
              </span>
            </div>

            <div className="space-y-2 text-xs text-slate-300 font-medium">
              <div className="flex justify-between items-center">
                <span>First Aid Certification:</span>
                <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Community Support Certification:</span>
                <span className="font-mono font-bold text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> VERIFIED
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span>Proximity Distance:</span>
                <span className="font-mono font-bold text-cyan-300">{incident.distanceKm} km (Tiptur Area)</span>
              </div>
              <div className="flex justify-between items-center">
                <span>Availability Status:</span>
                <span className="font-mono font-bold text-emerald-400">AVAILABLE</span>
              </div>
            </div>
          </div>

          {/* Action CTA */}
          <button
            onClick={() => setShowSafetyCheck(true)}
            className="w-full py-3.5 bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-xs rounded-xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>PROCEED TO SAFETY ACKNOWLEDGMENT</span>
            <ArrowRight className="w-4 h-4" />
          </button>

        </div>

        {/* Safety Check Modal */}
        {showSafetyCheck && (
          <SafetyCheck
            incident={incident}
            onConfirm={handleSafetyConfirm}
            onCancel={() => setShowSafetyCheck(false)}
          />
        )}

      </motion.div>
    </div>
  );
};
