import React from 'react';
import { User, ShieldCheck, MapPin, Award, Clock, Phone, Mail, CheckCircle2 } from 'lucide-react';
import { useVolunteer } from '../../context/VolunteerContext';

export const VolunteerProfile: React.FC = () => {
  const { profile, availability } = useVolunteer();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-emerald-400 flex items-center justify-center font-extrabold text-xl shadow-md">
            {profile.name.split(' ').map((n) => n[0]).join('')}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {profile.name}
              </h2>
              <span className="px-2.5 py-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> IDENTITY VERIFIED
              </span>
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              VOLUNTEER REGISTRATION ID: {profile.id} • EXPERIENCE: {profile.experienceYears} YEARS
            </p>
          </div>
        </div>

        <span className="px-3.5 py-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
          AVAILABILITY: {availability}
        </span>
      </div>

      {/* Profile Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Contact & Region */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            OPERATIONAL DETAILS & AREA
          </h4>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Operating Region:</span>
                <span className="text-slate-600 font-medium">{profile.operatingArea}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
              <Phone className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Verified Mobile Desk:</span>
                <span className="text-slate-600 font-mono font-medium">{profile.phone}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
              <Mail className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Volunteer Registry Email:</span>
                <span className="text-slate-600 font-mono font-medium">{profile.email}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Verified Training Summary */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            VERIFIED TRAINING & CERTIFICATIONS
          </h4>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            {profile.trainingSummary.map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
