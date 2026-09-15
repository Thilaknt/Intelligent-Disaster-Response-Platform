import React from 'react';
import { motion } from 'framer-motion';
import { Radio, Cpu, Network, Navigation, CheckCircle, ArrowRight } from 'lucide-react';
import { HOW_IT_WORKS_STEPS } from '../../data/mockNetwork';

export const HowItWorks: React.FC = () => {
  const getIcon = (name: string) => {
    switch (name) {
      case 'Radio':
        return <Radio className="w-6 h-6 text-red-600" />;
      case 'Cpu':
        return <Cpu className="w-6 h-6 text-cyan-700" />;
      case 'Network':
        return <Network className="w-6 h-6 text-indigo-600" />;
      case 'Navigation':
        return <Navigation className="w-6 h-6 text-emerald-600" />;
      default:
        return <Radio className="w-6 h-6 text-cyan-600" />;
    }
  };

  return (
    <section id="how-it-works" className="py-24 bg-[#F8F9FA] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 pb-6 border-b border-slate-200">
          <div className="space-y-3">
            <span className="text-xs font-bold tracking-widest text-cyan-800 uppercase px-3 py-1 rounded-md bg-cyan-100/80 border border-cyan-200">
              OPERATIONAL PROTOCOL
            </span>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight">
              How the Platform Works
            </h2>
          </div>

          <p className="mt-4 md:mt-0 text-slate-600 max-w-md text-sm font-medium">
            From fragmented field distress signals to synchronized multi-agency dispatch in under 45 seconds.
          </p>
        </div>

        {/* Editorial Timeline / Flowing Composition */}
        <div className="relative">
          
          {/* Vertical Connecting Axis Line for Desktop */}
          <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 -translate-x-1/2 w-0.5 bg-gradient-to-b from-cyan-400 via-indigo-500 to-emerald-500 opacity-30" />

          <div className="space-y-16 lg:space-y-24">
            {HOW_IT_WORKS_STEPS.map((step, idx) => {
              const isEven = idx % 2 === 0;

              return (
                <motion.div
                  key={step.number}
                  initial={{ opacity: 0, y: 40 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-80px' }}
                  transition={{ duration: 0.6, delay: idx * 0.1 }}
                  className={`relative flex flex-col lg:flex-row items-center gap-8 lg:gap-16 ${
                    isEven ? 'lg:flex-row-reverse' : ''
                  }`}
                >
                  
                  {/* Timeline Center Node Badge for Desktop */}
                  <div className="hidden lg:flex absolute left-1/2 -translate-x-1/2 w-12 h-12 rounded-full bg-white border-4 border-slate-900 items-center justify-center font-extrabold text-sm text-slate-900 shadow-lg z-10">
                    {step.number}
                  </div>

                  {/* Left Side Content Box */}
                  <div className={`w-full lg:w-1/2 ${isEven ? 'lg:text-right' : 'lg:text-left'}`}>
                    <div className="space-y-4">
                      
                      <div className={`flex items-center gap-3 ${isEven ? 'lg:justify-end' : ''}`}>
                        <span className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-900 text-white font-mono font-bold text-xs">
                          {step.number}
                        </span>
                        <span className="text-xs font-mono font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-2.5 py-1 rounded border border-cyan-200">
                          STAGE {step.number}
                        </span>
                      </div>

                      <h3 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                        {step.title}
                      </h3>

                      <p className="text-base sm:text-lg font-semibold text-slate-800 leading-snug">
                        "{step.shortDesc}"
                      </p>

                      <p className="text-sm text-slate-600 leading-relaxed max-w-lg">
                        {step.fullDesc}
                      </p>

                      <div className={`pt-2 flex items-center gap-2 text-xs font-bold text-slate-700 ${isEven ? 'lg:justify-end' : ''}`}>
                        <CheckCircle className="w-4 h-4 text-emerald-600" />
                        <span>{step.keyFeature}</span>
                      </div>

                    </div>
                  </div>

                  {/* Right Side Visual Graphic Display (Non-card, asymmetric feature snippet) */}
                  <div className="w-full lg:w-1/2">
                    <div className="relative p-6 sm:p-8 rounded-2xl bg-white border border-slate-200/90 shadow-xl shadow-slate-900/5 hover:border-cyan-300 transition-colors">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                            {getIcon(step.iconName)}
                          </div>
                          <div>
                            <span className="text-xs font-bold text-slate-900 block">
                              PROTOCOL MODULE #{step.number}
                            </span>
                            <span className="text-[11px] font-medium text-slate-500">
                              System State: Active Operational
                            </span>
                          </div>
                        </div>
                        <span className="text-xs font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">
                          READY
                        </span>
                      </div>

                      {/* Mock Interactive Telemetry Preview */}
                      <div className="bg-slate-900 rounded-xl p-4 text-xs font-mono text-slate-300 space-y-2">
                        <div className="flex items-center justify-between text-[11px] text-slate-400 border-b border-slate-800 pb-2">
                          <span>TELEMETRY STREAM</span>
                          <span className="text-cyan-400">LATENCY &lt;12ms</span>
                        </div>
                        <p className="text-slate-200">
                          &gt; {step.title}: {step.keyFeature}
                        </p>
                        <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                          <div className="bg-gradient-to-r from-cyan-500 to-emerald-400 h-full w-3/4 animate-pulse" />
                        </div>
                      </div>
                    </div>
                  </div>

                </motion.div>
              );
            })}
          </div>

        </div>
      </div>
    </section>
  );
};
