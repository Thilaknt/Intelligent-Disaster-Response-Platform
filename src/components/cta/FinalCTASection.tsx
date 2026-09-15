import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Radio, ArrowRight, ShieldCheck, Network } from 'lucide-react';

interface FinalCTASectionProps {
  onOpenReportModal?: () => void;
  onOpenExploreModal: () => void;
}

export const FinalCTASection: React.FC<FinalCTASectionProps> = ({ onOpenReportModal, onOpenExploreModal }) => {
  const navigate = useNavigate();
  return (
    <section className="py-24 bg-slate-950 text-white relative overflow-hidden">
      
      {/* Background Operational Pulse Grid */}
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] bg-cyan-500/10 blur-3xl rounded-full pointer-events-none" />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center space-y-8">
        
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-900 border border-slate-800 text-cyan-400 text-xs font-bold tracking-wider uppercase shadow-md">
          <Network className="w-4 h-4 text-cyan-400 animate-pulse" />
          INTELLIGENT OPERATIONAL MESH
        </div>

        <h2 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-tight">
          Response is a network. <br />
          <span className="text-cyan-400 underline decoration-cyan-500/40 decoration-wavy underline-offset-8">
            Let's make it visible.
          </span>
        </h2>

        <p className="text-lg sm:text-xl text-slate-300 max-w-2xl mx-auto font-normal leading-relaxed">
          Connect people, emergency services and response resources through one intelligent operational layer.
        </p>

        {/* CTAs */}
        <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={() => navigate('/emergency')}
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg shadow-red-600/30 transition-all duration-200 gap-3 cursor-pointer hover:-translate-y-0.5"
          >
            <Radio className="w-5 h-5 animate-pulse" />
            <span>Report an Emergency</span>
          </button>

          <button
            onClick={onOpenExploreModal}
            className="w-full sm:w-auto inline-flex items-center justify-center px-8 py-4 text-base font-semibold text-slate-200 bg-slate-900 hover:bg-slate-850 border border-slate-700 rounded-xl shadow-md transition-all duration-200 gap-2.5 cursor-pointer hover:border-cyan-500 group"
          >
            <ShieldCheck className="w-5 h-5 text-cyan-400 group-hover:scale-110 transition-transform" />
            <span>Join the Response Network</span>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>

        <p className="text-xs text-slate-500 pt-2 font-mono">
          RESQ AI OPERATIONAL PLATFORM • OPEN FOR AGENCY INTEROPERABILITY
        </p>

      </div>
    </section>
  );
};
