import React, { useRef } from 'react';
import { Sparkles, MonitorPlay } from 'lucide-react';

export const DemoVideoSection: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);

  return (
    <section id="demo-video" className="py-16 lg:py-24 bg-slate-900 text-white relative overflow-hidden border-y border-slate-800">
      {/* Background Soft Glow Effects */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[700px] bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-0 right-0 w-96 h-96 bg-red-500/5 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 space-y-10 text-center">
        
        {/* Header Block */}
        <div className="max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-mono font-bold tracking-widest text-cyan-300 bg-cyan-950/80 border border-cyan-800 shadow-xs uppercase">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-pulse" />
            <span>RESQ AI • SIH 2026 DEMO</span>
          </div>

          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black tracking-tight text-white uppercase font-sans">
            SEE RESQ AI IN ACTION
          </h2>

          <p className="text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-2xl mx-auto">
            Experience how ResQ AI connects citizen reporting, AI-assisted incident understanding, GIS intelligence, human-controlled dispatch, response coordination, and recovery in one platform.
          </p>
        </div>

        {/* Video Player Container */}
        <div className="max-w-5xl mx-auto">
          <div className="relative rounded-3xl overflow-hidden border-2 border-slate-700/80 bg-black shadow-2xl shadow-cyan-950/30 group">
            {/* Responsive 16:9 Aspect Ratio Container */}
            <div className="relative aspect-video w-full overflow-hidden bg-slate-950 flex items-center justify-center">
              <video
                ref={videoRef}
                controls
                playsInline
                preload="metadata"
                className="w-full h-full object-contain rounded-3xl"
              >
                <source src="/resq-ai-demo.mp4" type="video/mp4" />
                Your browser does not support HTML5 video playback.
              </video>
            </div>
          </div>
          
          <div className="mt-4 flex items-center justify-between text-xs text-slate-400 font-mono px-2">
            <span className="flex items-center gap-1.5 text-cyan-400 font-semibold">
              <MonitorPlay className="w-4 h-4" /> Official SIH 2026 Live Platform Demonstration
            </span>
            <span className="hidden sm:inline text-slate-500">
              HTML5 Native Stream • 100% Client-Side Local Asset
            </span>
          </div>
        </div>

      </div>
    </section>
  );
};
