import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, UserCheck, Lock, WifiOff, Award } from 'lucide-react';

export const TrustSafetySection: React.FC = () => {
  const trustPillars = [
    {
      id: 'verified',
      icon: <ShieldCheck className="w-6 h-6 text-cyan-600" />,
      title: 'VERIFIED AGENCIES',
      subtitle: 'Strict Identity Authorization',
      description: 'Emergency agencies and official volunteer units undergo strict credential verification before entering the live operational graph. No unauthorized nodes.',
    },
    {
      id: 'human-in-the-loop',
      icon: <UserCheck className="w-6 h-6 text-cyan-600" />,
      title: 'HUMAN-IN-THE-LOOP AI',
      subtitle: 'Decision Guardrails',
      description: 'AI assists assessment, categorization, and resource matching — but authorized emergency commanders retain 100% final oversight over critical dispatch actions.',
    },
    {
      id: 'privacy',
      icon: <Lock className="w-6 h-6 text-cyan-600" />,
      title: 'PRIVACY & ROLE-BASED ACCESS',
      subtitle: 'Data Minimization Protocol',
      description: 'Citizen contact telemetry and precise GPS coordinates are exposed strictly based on operational necessity to assigned responders.',
    },
    {
      id: 'resilient',
      icon: <WifiOff className="w-6 h-6 text-cyan-600" />,
      title: 'RESILIENT MESH FALLBACK',
      subtitle: 'Low-Connectivity Operating Mode',
      description: 'Architected for degraded cellular towers, supporting peer-to-peer Bluetooth mesh synchronization, SMS fallback, and offline offline-first queuing.',
    },
  ];

  return (
    <section id="trust" className="py-24 bg-[#F8F9FA] relative border-t border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header Block */}
        <div className="max-w-3xl mx-auto text-center space-y-3 mb-16">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-widest text-slate-700 bg-slate-200/80 border border-slate-300">
            <Award className="w-3.5 h-3.5 text-slate-900" />
            INSTITUTIONAL GOVERNANCE & COMPLIANCE
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight">
            Designed for decisions that matter.
          </h2>

          <p className="text-base sm:text-lg text-slate-600 font-normal">
            Operational integrity, data governance, and life-safety guardrails embedded into every layer of the platform architecture.
          </p>
        </div>

        {/* 4 Pillars Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {trustPillars.map((pillar) => (
            <div
              key={pillar.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-sm hover:shadow-md hover:border-cyan-300 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <div className="w-12 h-12 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center mb-5">
                  {pillar.icon}
                </div>

                <span className="text-[10px] font-mono font-bold tracking-wider text-cyan-800 uppercase block mb-1">
                  {pillar.title}
                </span>

                <h3 className="text-lg font-bold text-slate-900 mb-2">
                  {pillar.subtitle}
                </h3>

                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  {pillar.description}
                </p>
              </div>

              <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-[10px] font-semibold text-slate-400">
                <span>GOVERNANCE PROTOCOL</span>
                <span className="text-emerald-600 font-bold">COMPLIANT</span>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};
