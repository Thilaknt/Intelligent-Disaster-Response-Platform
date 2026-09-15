import React from 'react';
import { motion } from 'framer-motion';
import { Radio, FileText, Mic, Image, ArrowRight, Check } from 'lucide-react';
import { ReportMethod } from '../../types/emergency';

interface ReportMethodSelectorProps {
  selectedMethod: ReportMethod;
  onSelectMethod: (method: ReportMethod) => void;
}

export const ReportMethodSelector: React.FC<ReportMethodSelectorProps> = ({
  selectedMethod,
  onSelectMethod,
}) => {
  const methods = [
    {
      id: 'SOS' as ReportMethod,
      step: '01',
      title: 'SOS EMERGENCY',
      subtitle: 'Start an immediate emergency report.',
      badge: 'HIGH PRIORITY',
      icon: <Radio className="w-6 h-6 text-red-600 animate-pulse" />,
      cardBg: 'bg-linear-to-b from-red-50/70 to-white border-red-300 hover:border-red-500 shadow-red-900/5',
      selectedBg: 'bg-red-50 border-red-600 ring-2 ring-red-500/20 shadow-md',
      accentColor: 'text-red-700',
    },
    {
      id: 'TEXT' as ReportMethod,
      step: '02',
      title: 'TEXT DESCRIPTION',
      subtitle: 'Describe what is happening.',
      badge: 'STRUCTURED',
      icon: <FileText className="w-6 h-6 text-cyan-600" />,
      cardBg: 'bg-white border-slate-200 hover:border-cyan-400',
      selectedBg: 'bg-cyan-50/80 border-cyan-600 ring-2 ring-cyan-500/20 shadow-md',
      accentColor: 'text-cyan-800',
    },
    {
      id: 'VOICE' as ReportMethod,
      step: '03',
      title: 'VOICE EXPLANATION',
      subtitle: 'Explain the situation naturally.',
      badge: 'HANDS-FREE',
      icon: <Mic className="w-6 h-6 text-indigo-600" />,
      cardBg: 'bg-white border-slate-200 hover:border-indigo-400',
      selectedBg: 'bg-indigo-50/80 border-indigo-600 ring-2 ring-indigo-500/20 shadow-md',
      accentColor: 'text-indigo-800',
    },
    {
      id: 'MEDIA' as ReportMethod,
      step: '04',
      title: 'PHOTO / VIDEO',
      subtitle: 'Share an image or video.',
      badge: 'VISUAL EVIDENCE',
      icon: <Image className="w-6 h-6 text-emerald-600" />,
      cardBg: 'bg-white border-slate-200 hover:border-emerald-400',
      selectedBg: 'bg-emerald-50/80 border-emerald-600 ring-2 ring-emerald-500/20 shadow-md',
      accentColor: 'text-emerald-800',
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
          How would you like to report it?
        </h2>
        <span className="text-xs font-mono font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded">
          SELECT 1 METHOD
        </span>
      </div>

      {/* Asymmetric 4-card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {methods.map((method) => {
          const isSelected = selectedMethod === method.id;

          return (
            <motion.button
              key={method.id}
              onClick={() => onSelectMethod(method.id)}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.99 }}
              className={`text-left rounded-2xl p-5 border transition-all duration-200 cursor-pointer relative group flex flex-col justify-between ${
                isSelected ? method.selectedBg : method.cardBg
              }`}
              aria-label={`Select ${method.title} report method`}
            >
              <div>
                {/* Header Row */}
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-white shadow-2xs border border-slate-200">
                      {method.icon}
                    </div>
                    <span className="text-xs font-mono font-bold text-slate-400">
                      METHOD {method.step}
                    </span>
                  </div>

                  <span
                    className={`text-[10px] font-bold tracking-wider px-2 py-0.5 rounded uppercase border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-100 text-slate-600 border-slate-200'
                    }`}
                  >
                    {method.badge}
                  </span>
                </div>

                {/* Title & Subtitle */}
                <h3 className={`text-lg font-extrabold tracking-tight ${method.accentColor}`}>
                  {method.title}
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal mt-1">
                  {method.subtitle}
                </p>
              </div>

              {/* Bottom selection indicator bar */}
              <div className="mt-4 pt-3 border-t border-slate-200/80 flex items-center justify-between text-xs font-semibold">
                <span className={isSelected ? 'text-slate-900 font-bold' : 'text-slate-500'}>
                  {isSelected ? 'Active Selection' : 'Click to select'}
                </span>
                {isSelected ? (
                  <span className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                ) : (
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform" />
                )}
              </div>
            </motion.button>
          );
        })}
      </div>
    </div>
  );
};
