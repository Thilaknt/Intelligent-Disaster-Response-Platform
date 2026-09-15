import React from 'react';
import { Building2, ShieldCheck, MapPin, Phone, Award, CheckCircle2 } from 'lucide-react';
import { useAgency } from '../../context/AgencyContext';

export const AgencyProfile: React.FC = () => {
  const { profile, operationalStatus } = useAgency();

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-md space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-slate-900 text-cyan-400 flex items-center justify-center font-bold text-xl shadow-md">
            <Building2 className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                {profile.agencyName}
              </h2>
              {profile.isVerified && (
                <span className="px-2.5 py-1 text-xs font-mono font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" /> VERIFIED
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              REGISTRATION ID: {profile.registrationId} • TYPE: {profile.agencyType}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 text-xs font-mono font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
            STATUS: {operationalStatus}
          </span>
        </div>
      </div>

      {/* Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Left Column: Region & Base */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            OPERATIONAL BOUNDARIES & BASE
          </h4>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
            <div className="flex items-start gap-2.5">
              <MapPin className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Operating Region:</span>
                <span className="text-slate-600 font-medium">{profile.operatingRegion}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
              <Building2 className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Base Station Location:</span>
                <span className="text-slate-600 font-medium">{profile.baseLocation}</span>
              </div>
            </div>

            <div className="flex items-start gap-2.5 pt-2 border-t border-slate-200">
              <Phone className="w-4 h-4 text-cyan-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-slate-900 block">Emergency Desk Contact:</span>
                <span className="text-slate-600 font-mono font-medium">{profile.contactDesk}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Verified Capabilities */}
        <div className="space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">
            VERIFIED OPERATIONAL CAPABILITIES
          </h4>

          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5">
            {profile.capabilities.map((cap) => (
              <div key={cap} className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{cap}</span>
              </div>
            ))}
          </div>
        </div>

      </div>

    </div>
  );
};
