import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Radio, Compass, ShieldCheck, ArrowRight, Activity, Users, Building2, Play } from 'lucide-react';
import { LiveNetworkVisualization } from './LiveNetworkVisualization';
import { heroContainerVariants, heroChildVariants } from '../../lib/animations';

interface HeroSectionProps {
  onOpenReportModal?: () => void;
  onOpenExploreModal: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onOpenReportModal, onOpenExploreModal }) => {
  const navigate = useNavigate();
  return (
    <section className="relative pt-28 pb-16 lg:pt-36 lg:pb-24 overflow-hidden bg-radial-hero">
      
      {/* Background Soft Grid Overlay */}
      <div className="absolute inset-0 bg-grid-pattern opacity-30 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          
          {/* Left Column — Core Brand Message & CTAs */}
          <motion.div
            className="lg:col-span-7 space-y-6 text-left"
            variants={heroContainerVariants}
            initial="hidden"
            animate="visible"
          >
            {/* Eyebrow Pill */}
            <motion.div variants={heroChildVariants} className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-wider text-cyan-800 bg-cyan-100/80 border border-cyan-200 shadow-2xs">
                <Activity className="w-3.5 h-3.5 text-cyan-600 animate-pulse" />
                INTELLIGENT DISASTER RESPONSE
              </span>
            </motion.div>

            {/* Headline */}
            <motion.h1
              variants={heroChildVariants}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-950 leading-[1.08]"
            >
              When Disaster Strikes, <br className="hidden sm:inline" />
              <span className="text-cyan-700 underline decoration-cyan-300 decoration-wavy underline-offset-8">
                Coordination
              </span>{' '}
              Shouldn't.
            </motion.h1>

            {/* Supporting paragraph */}
            <motion.p
              variants={heroChildVariants}
              className="text-lg sm:text-xl text-slate-600 max-w-2xl font-normal leading-relaxed"
            >
              Connect emergency reports with verified responders, operational resources and real-time location intelligence — from the first alert to resolution.
            </motion.p>

            {/* CTA Buttons */}
            <motion.div variants={heroChildVariants} className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-2">
              <button
                onClick={() => navigate('/emergency')}
                className="inline-flex items-center justify-center px-6 py-3.5 text-base font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl shadow-lg shadow-red-600/20 transition-all duration-200 gap-2.5 cursor-pointer hover:-translate-y-0.5"
              >
                <Radio className="w-5 h-5 animate-pulse" />
                <span>Report an Emergency</span>
              </button>

              <button
                onClick={onOpenExploreModal}
                className="inline-flex items-center justify-center px-6 py-3.5 text-base font-semibold text-slate-800 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl shadow-xs transition-all duration-200 gap-2 cursor-pointer hover:border-slate-400 group"
              >
                <Compass className="w-5 h-5 text-cyan-700 group-hover:rotate-45 transition-transform" />
                <span>Explore the Response Network</span>
              </button>

              <button
                onClick={() => {
                  const el = document.getElementById('demo-video');
                  if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
                className="inline-flex items-center justify-center px-5 py-3.5 text-base font-semibold text-slate-900 bg-cyan-50 hover:bg-cyan-100 border border-cyan-300 rounded-xl shadow-xs transition-all duration-200 gap-2 cursor-pointer hover:border-cyan-400 group"
              >
                <Play className="w-4 h-4 text-cyan-700 fill-cyan-700 group-hover:scale-110 transition-transform" />
                <span>Watch Demo</span>
              </button>
            </motion.div>

            {/* Subtle Trust Statement */}
            <motion.div
              variants={heroChildVariants}
              className="pt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold text-slate-500 border-t border-slate-200/80"
            >
              <span>Built for</span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-bold px-2 py-0.5 bg-white border border-slate-200 rounded-md">
                <Users className="w-3 h-3 text-cyan-600" /> citizens
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-bold px-2 py-0.5 bg-white border border-slate-200 rounded-md">
                <Building2 className="w-3 h-3 text-cyan-600" /> emergency services
              </span>
              <span>•</span>
              <span className="inline-flex items-center gap-1 text-slate-700 font-bold px-2 py-0.5 bg-white border border-slate-200 rounded-md">
                <ShieldCheck className="w-3 h-3 text-emerald-600" /> trained volunteers
              </span>
            </motion.div>

          </motion.div>

          {/* Right Column — Abstract Live Response Network Visualization */}
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
          >
            <LiveNetworkVisualization />
          </motion.div>

        </div>
      </div>
    </section>
  );
};
