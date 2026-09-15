import React from 'react';
import { motion } from 'framer-motion';
import { ShieldAlert, Building2, Users, Radio, MapPin, MessageSquare, ShieldCheck, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';

export const ThreeSidesSection: React.FC = () => {
  return (
    <section id="roles" className="py-24 bg-white relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl space-y-3 mb-16">
          <span className="text-xs font-bold tracking-widest text-cyan-800 uppercase px-3 py-1 rounded-md bg-cyan-100/80 border border-cyan-200">
            TRIPLE STAKEHOLDER ARCHITECTURE
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight">
            Built for Three Sides of Response
          </h2>
          <p className="text-base sm:text-lg text-slate-600 font-normal">
            Disaster response is an interconnected ecosystem. ResQ AI delivers role-specific operational tools for citizens, professional agencies, and verified volunteers.
          </p>
        </div>

        {/* 3 Distinct Role Cards with Unique Visual Treatment */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          
          {/* ROLE 1: CITIZENS (Warm Red Accent Accentuated Card) */}
          <div className="group relative rounded-3xl bg-linear-to-b from-red-50/50 via-white to-white border border-red-200/80 p-8 shadow-lg shadow-red-900/5 hover:border-red-400 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md shadow-red-600/30 mb-6">
                <ShieldAlert className="w-6 h-6" />
              </div>

              <div className="space-y-2 mb-6">
                <span className="text-xs font-bold tracking-widest text-red-600 uppercase">
                  FOR CITIZENS & FAMILIES
                </span>
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Report the emergency. <br />
                  Stay informed.
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Zero-friction intake for citizens facing danger, with real-time status updates as help approaches.
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-3 border-t border-red-100 pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-red-100 text-red-700 mt-0.5">
                    <Radio className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">One-Touch SOS & Voice Reporting</h4>
                    <p className="text-[11px] text-slate-500">Broadcast location & audio notes even without data signal via SMS fallback.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-red-100 text-red-700 mt-0.5">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Live Precision Location Sharing</h4>
                    <p className="text-[11px] text-slate-500">Dynamic GPS tracking updates first responders as you move.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-red-100 text-red-700 mt-0.5">
                    <Activity className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Real-Time Response Status</h4>
                    <p className="text-[11px] text-slate-500">Track assigned unit ETA and receive critical safety instructions.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100">
              <span className="text-[11px] font-bold text-red-700 bg-red-50 px-3 py-1 rounded-full border border-red-200 inline-block">
                Citizen Portal Active
              </span>
            </div>
          </div>

          {/* ROLE 2: EMERGENCY SERVICES (Navy Institutional Command Card) */}
          <div className="group relative rounded-3xl bg-slate-900 text-white border border-slate-800 p-8 shadow-xl shadow-slate-900/20 hover:border-cyan-500 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-cyan-600 text-white flex items-center justify-center shadow-md shadow-cyan-600/30 mb-6">
                <Building2 className="w-6 h-6" />
              </div>

              <div className="space-y-2 mb-6">
                <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase">
                  FOR EMERGENCY AGENCIES
                </span>
                <h3 className="text-2xl font-extrabold text-white tracking-tight">
                  Know the incident. <br />
                  Know your resources.
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed font-normal">
                  Unified command cockpit for fire, medical, police, and municipal disaster management authorities.
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-3 border-t border-slate-800 pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-slate-800 text-cyan-400 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Verified Agency Rostering</h4>
                    <p className="text-[11px] text-slate-400">Strict cryptographically verified authentication for command nodes.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-slate-800 text-cyan-400 mt-0.5">
                    <Activity className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Live Availability & Equipment Telemetry</h4>
                    <p className="text-[11px] text-slate-400">Monitor active unit status, fuel, personnel count, and specialization.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-slate-800 text-cyan-400 mt-0.5">
                    <Building2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white">Automated Multi-Agency Dispatch</h4>
                    <p className="text-[11px] text-slate-400">Coordinated task allocation across fire, medical, and rescue departments.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-800">
              <span className="text-[11px] font-bold text-cyan-300 bg-cyan-950 px-3 py-1 rounded-full border border-cyan-800 inline-block">
                Government & Agency Command Grade
              </span>
            </div>
          </div>

          {/* ROLE 3: VOLUNTEERS (Emerald Safety-Aware Card) */}
          <div className="group relative rounded-3xl bg-linear-to-b from-emerald-50/50 via-white to-white border border-emerald-200/80 p-8 shadow-lg shadow-emerald-900/5 hover:border-emerald-400 transition-all duration-300 flex flex-col justify-between">
            <div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-md shadow-emerald-600/30 mb-6">
                <Users className="w-6 h-6" />
              </div>

              <div className="space-y-2 mb-6">
                <span className="text-xs font-bold tracking-widest text-emerald-700 uppercase">
                  FOR VERIFIED VOLUNTEERS
                </span>
                <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Help where you're qualified.
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed font-medium">
                  Controlled task assignment for trained community volunteers, CERT teams, and specialized medics.
                </p>
              </div>

              {/* Feature Checklist */}
              <div className="space-y-3 border-t border-emerald-100 pt-6">
                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-emerald-100 text-emerald-700 mt-0.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Verified Skills & Certification Registry</h4>
                    <p className="text-[11px] text-slate-500">First aid, ham radio, logistics, and boat operation credentialing.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-emerald-100 text-emerald-700 mt-0.5">
                    <AlertTriangle className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Safety-Aware Task Filtering</h4>
                    <p className="text-[11px] text-slate-500">Volunteers are never assigned to high-hazard P1 fire or collapse zones without command clearance.</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="p-1 rounded bg-emerald-100 text-emerald-700 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Eligible Assistance Requests</h4>
                    <p className="text-[11px] text-slate-500">Shelter management, food distribution, and non-critical welfare checks.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-slate-100">
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 inline-block">
                CERT & Volunteer Network
              </span>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
};
