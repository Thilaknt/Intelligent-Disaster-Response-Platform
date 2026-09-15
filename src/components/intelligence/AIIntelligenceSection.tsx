import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Cpu, ArrowDown, ShieldAlert, Sparkles, CheckCircle2, MessageSquare, Layers, FileCheck } from 'lucide-react';
import { MOCK_AI_TRANSFORMATION } from '../../data/mockNetwork';

export const AIIntelligenceSection: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'sample1' | 'sample2'>('sample1');

  return (
    <section id="intelligence" className="py-24 bg-[#F8F9FA] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Section Header */}
        <div className="max-w-3xl space-y-3 mb-16">
          <span className="text-xs font-bold tracking-widest text-cyan-800 uppercase px-3 py-1 rounded-md bg-cyan-100/80 border border-cyan-200">
            OPERATIONAL TRIAGE
          </span>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-slate-950 tracking-tight">
            Intelligence where every second matters.
          </h2>
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed">
            ResQ AI helps transform text, voice and visual emergency reports into structured incident information — assisting responders with faster triage and resource identification.
          </p>
        </div>

        {/* Technical Transformation Pipeline Visual (Non-Chatbot Triage Engine) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* STAGE 1: RAW UNSTRUCTURED REPORT (4 Cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-lg shadow-slate-900/5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  01. RAW INTAKE STREAM
                </span>
                <span className="text-[10px] font-mono text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded font-bold border border-cyan-200">
                  CITIZEN ALERT
                </span>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 font-mono text-sm text-slate-800 leading-relaxed relative">
                  <span className="text-slate-400 text-xs block mb-1 font-sans">User Voice-to-Text Input:</span>
                  "{MOCK_AI_TRANSFORMATION.rawText}"
                </div>

                <div className="space-y-2 text-xs text-slate-500 font-medium">
                  <div className="flex items-center justify-between">
                    <span>Source Intake:</span>
                    <span className="font-semibold text-slate-700">{MOCK_AI_TRANSFORMATION.source}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Timestamp:</span>
                    <span className="font-semibold text-slate-700">{MOCK_AI_TRANSFORMATION.timestamp}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>GPS Telemetry:</span>
                    <span className="font-semibold text-emerald-600">37.7749° N, 122.4194° W</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-100 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 uppercase tracking-widest">
                AUTOMATED NLP PIPELINE <ArrowDown className="w-4 h-4 text-cyan-600 lg:-rotate-90 animate-bounce" />
              </span>
            </div>
          </div>

          {/* STAGE 2: AI STRUCTURED ANALYSIS (4 Cols) */}
          <div className="lg:col-span-4 bg-slate-900 border border-slate-800 text-white rounded-3xl p-6 shadow-xl flex flex-col justify-between relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none" />

            <div>
              <div className="flex items-center justify-between border-b border-slate-800 pb-4 mb-4">
                <span className="text-xs font-mono font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Cpu className="w-4 h-4 text-cyan-400" />
                  02. AI TRIAGE ANALYSIS
                </span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded font-bold border border-emerald-800 flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> {MOCK_AI_TRANSFORMATION.confidenceScore}% CONFIDENCE
                </span>
              </div>

              <div className="space-y-3.5 text-xs">
                
                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Disaster Classification:</span>
                  <span className="text-sm font-bold text-cyan-300">
                    {MOCK_AI_TRANSFORMATION.extractedDisaster}
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Triage Priority:</span>
                  <span className="text-xs font-extrabold text-red-400 bg-red-950 px-2.5 py-1 rounded border border-red-800">
                    {MOCK_AI_TRANSFORMATION.extractedPriorityText}
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                  <span className="text-slate-400 font-semibold">Possible Affected:</span>
                  <span className="text-sm font-extrabold text-white">
                    {MOCK_AI_TRANSFORMATION.possibleAffected} Persons Trapped
                  </span>
                </div>

                <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5">
                  <span className="text-slate-400 font-semibold block">Required Operational Services:</span>
                  <div className="flex flex-wrap gap-1">
                    {MOCK_AI_TRANSFORMATION.requiredServices.map((req) => (
                      <span key={req} className="px-2 py-0.5 text-[11px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-800 rounded">
                        {req}
                      </span>
                    ))}
                  </div>
                </div>

              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-800 text-center">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-cyan-400 uppercase tracking-widest">
                DISPATCH SCHEDULER <ArrowDown className="w-4 h-4 text-emerald-400 lg:-rotate-90 animate-bounce" />
              </span>
            </div>
          </div>

          {/* STAGE 3: ACTIONABLE DISPATCH INCIDENT (4 Cols) */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-3xl p-6 shadow-lg shadow-slate-900/5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-4">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                  <FileCheck className="w-4 h-4 text-emerald-600" />
                  03. ACTIONABLE DISPATCH
                </span>
                <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">
                  SYNCHRONIZED
                </span>
              </div>

              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400 border-b border-slate-800 pb-2">
                    <span>RECOMMENDED DECISION</span>
                    <span className="text-emerald-400 font-bold">HUMAN VERIFIED</span>
                  </div>
                  <p className="text-base font-extrabold text-white leading-snug">
                    "{MOCK_AI_TRANSFORMATION.recommendedAction}"
                  </p>
                </div>

                <div className="space-y-2 text-xs font-medium text-slate-600">
                  <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Fire Rescue Unit A assigned (ETA 5m)</span>
                  </div>
                  <div className="flex items-center gap-2 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Ambulance Unit B assigned (ETA 7m)</span>
                  </div>
                </div>
              </div>
            </div>

            <button className="w-full mt-6 py-3 px-4 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-xl shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer">
              <span>View Dispatch Execution Log</span>
            </button>
          </div>

        </div>

      </div>
    </section>
  );
};
