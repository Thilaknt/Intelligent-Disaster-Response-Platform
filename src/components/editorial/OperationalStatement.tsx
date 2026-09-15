import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { FileText, Cpu, GitMerge, Send, CheckCircle2, ArrowRight } from 'lucide-react';
import { OPERATIONAL_PROGRESSION } from '../../data/mockNetwork';

export const OperationalStatement: React.FC = () => {
  const [activeStep, setActiveStep] = useState<string>('report');

  const getStepIcon = (id: string) => {
    switch (id) {
      case 'report':
        return <FileText className="w-5 h-5" />;
      case 'understand':
        return <Cpu className="w-5 h-5" />;
      case 'match':
        return <GitMerge className="w-5 h-5" />;
      case 'respond':
        return <Send className="w-5 h-5" />;
      case 'resolve':
        return <CheckCircle2 className="w-5 h-5" />;
      default:
        return <FileText className="w-5 h-5" />;
    }
  };

  return (
    <section className="py-20 bg-slate-900 text-white relative overflow-hidden">
      
      {/* Background Subtle Grid */}
      <div className="absolute inset-0 bg-grid-pattern opacity-5 pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        
        {/* Editorial Heading Block */}
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <span className="text-xs font-bold tracking-widest text-cyan-400 uppercase bg-cyan-950/80 px-3 py-1 rounded-full border border-cyan-800">
            OPERATIONAL ARCHITECTURE
          </span>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
            From fragmented information <br className="hidden sm:inline" />
            to <span className="text-cyan-400">coordinated response</span>.
          </h2>

          <p className="text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed font-normal">
            During a disaster, knowing where help exists is only the beginning. The platform combines verified agency information, responder capabilities, availability, location and incident intelligence into one operational picture.
          </p>
        </div>

        {/* Horizontal Visual Progression Pipeline */}
        <div className="mt-16 pt-8 border-t border-slate-800">
          <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
            
            {OPERATIONAL_PROGRESSION.map((item, index) => {
              const isActive = activeStep === item.id;

              return (
                <div key={item.id} className="relative group">
                  
                  {/* Pipeline Item Box */}
                  <div
                    onClick={() => setActiveStep(item.id)}
                    className={`h-full cursor-pointer p-5 rounded-2xl border transition-all duration-300 flex flex-col justify-between ${
                      isActive
                        ? 'bg-slate-800/90 border-cyan-500 shadow-lg shadow-cyan-500/10'
                        : 'bg-slate-950/60 border-slate-800 hover:border-slate-700 hover:bg-slate-850'
                    }`}
                  >
                    <div>
                      {/* Top Header Row */}
                      <div className="flex items-center justify-between mb-4">
                        <div
                          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors ${
                            isActive
                              ? 'bg-cyan-500 text-slate-950 font-bold'
                              : 'bg-slate-800 text-slate-400 group-hover:text-cyan-400'
                          }`}
                        >
                          {getStepIcon(item.id)}
                        </div>

                        <span className="text-xs font-mono font-bold text-slate-500">
                          {item.step}
                        </span>
                      </div>

                      {/* Title & Tag */}
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold tracking-wider text-cyan-400 uppercase">
                          {item.tag}
                        </span>
                        <h3 className="text-lg font-extrabold text-white tracking-wide">
                          {item.title}
                        </h3>
                      </div>
                    </div>

                    {/* Short Explanation */}
                    <p className="mt-3 text-xs text-slate-400 leading-relaxed font-normal">
                      {item.description}
                    </p>
                  </div>

                  {/* Connecting Arrow for Desktop */}
                  {index < OPERATIONAL_PROGRESSION.length - 1 && (
                    <div className="hidden md:flex absolute -right-3 top-1/2 -translate-y-1/2 z-20 w-6 h-6 rounded-full bg-slate-900 border border-slate-700 items-center justify-center text-slate-500">
                      <ArrowRight className="w-3 h-3 text-cyan-400" />
                    </div>
                  )}

                </div>
              );
            })}

          </div>
        </div>

      </div>
    </section>
  );
};
