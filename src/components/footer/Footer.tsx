import React from 'react';
import { ShieldAlert, ArrowUp } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="bg-slate-950 text-slate-400 text-xs border-t border-slate-800 pt-16 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-slate-800">
          
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center text-cyan-400">
                <ShieldAlert className="w-4 h-4" />
              </div>
              <span className="font-extrabold text-base text-white tracking-tight">
                ResQ AI
              </span>
            </div>

            <p className="text-slate-400 text-xs max-w-sm leading-relaxed">
              Intelligent Disaster Management & Response Platform connecting citizens, verified emergency services, and trained volunteers through real-time operational intelligence.
            </p>

            <div className="pt-2">
              <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950 px-2.5 py-1 rounded border border-cyan-800">
                AI-POWERED DISASTER RESPONSE PLATFORM
              </span>
            </div>
          </div>

          {/* Links Col 1 */}
          <div className="md:col-span-3 space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-200">
              Platform Architecture
            </h4>
            <ul className="space-y-2 text-slate-400">
              <li><a href="#how-it-works" className="hover:text-cyan-400 transition-colors">How It Works</a></li>
              <li><a href="#response-network" className="hover:text-cyan-400 transition-colors">Response Network GIS</a></li>
              <li><a href="#intelligence" className="hover:text-cyan-400 transition-colors">AI Triage Intelligence</a></li>
              <li><a href="#roles" className="hover:text-cyan-400 transition-colors">Multi-Agency Roles</a></li>
            </ul>
          </div>

          {/* Links Col 2 */}
          <div className="md:col-span-4 space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-wider text-slate-200">
              Governance & Safety
            </h4>
            <ul className="space-y-2 text-slate-400">
              <li><a href="#trust" className="hover:text-cyan-400 transition-colors">Agency Verification Standards</a></li>
              <li><a href="#trust" className="hover:text-cyan-400 transition-colors">Human-in-the-Loop Dispatch</a></li>
              <li><a href="#trust" className="hover:text-cyan-400 transition-colors">Privacy & Role Access Control</a></li>
              <li><a href="#trust" className="hover:text-cyan-400 transition-colors">Low-Connectivity Resiliency</a></li>
            </ul>
          </div>

        </div>

        {/* Bottom Attribution Bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-slate-500">
          <div>
            <p className="font-semibold text-slate-400">
              ResQ AI — Disaster Management &amp; Response Coordination Platform
            </p>
            <p className="text-[10px] text-slate-600 mt-0.5">
              Demonstration prototype only. Does not claim official government affiliation prior to operational deployment.
            </p>
          </div>

          <button
            onClick={scrollToTop}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
          >
            <span>Back to top</span>
            <ArrowUp className="w-3.5 h-3.5 text-cyan-400" />
          </button>
        </div>

      </div>
    </footer>
  );
};
