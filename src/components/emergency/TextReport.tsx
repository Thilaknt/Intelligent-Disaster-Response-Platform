import React from 'react';
import { FileText, Sparkles, MapPin, ArrowRight } from 'lucide-react';
import { HELPFUL_TEXT_PROMPTS } from '../../data/mockEmergency';
import { LocationData } from '../../types/emergency';

interface TextReportProps {
  textValue: string;
  onChangeText: (text: string) => void;
  location: LocationData;
  onContinue: () => void;
  onCancel: () => void;
}

export const TextReport: React.FC<TextReportProps> = ({
  textValue,
  onChangeText,
  location,
  onContinue,
  onCancel,
}) => {
  const maxChars = 500;

  const handleAppendPrompt = (promptText: string) => {
    if (textValue.includes(promptText)) return;
    const prefix = textValue.trim() ? `${textValue.trim()}\n- ` : '- ';
    onChangeText(`${prefix}${promptText}: `);
  };

  return (
    <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl shadow-slate-900/5 space-y-6">
      
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-cyan-50 border border-cyan-100 text-cyan-700">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Text Incident Report
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              Structured text triage intake
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-cyan-800 bg-cyan-50 border border-cyan-200 px-2.5 py-1 rounded">
          METHOD 02 • TEXT
        </span>
      </div>

      {/* Large Input Area */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="block text-xs font-bold text-slate-800">
            Describe what is happening
          </label>
          <span className={`text-[11px] font-mono font-semibold ${
            textValue.length > maxChars ? 'text-red-600 font-bold' : 'text-slate-400'
          }`}>
            {textValue.length} / {maxChars} characters
          </span>
        </div>

        <textarea
          rows={5}
          value={textValue}
          onChange={(e) => onChangeText(e.target.value.slice(0, maxChars))}
          placeholder="Describe what is happening in detail..."
          className="w-full text-sm p-4 rounded-2xl border border-slate-300 focus:outline-hidden focus:ring-2 focus:ring-cyan-500 text-slate-900 leading-relaxed placeholder:text-slate-400 bg-slate-50/50"
        />
      </div>

      {/* Helpful Prompts Chips */}
      <div className="space-y-2 pt-1">
        <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
          Tap prompt chips to append context:
        </span>
        <div className="flex flex-wrap gap-2">
          {HELPFUL_TEXT_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => handleAppendPrompt(prompt)}
              className="text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-cyan-50 hover:text-cyan-800 border border-slate-200 hover:border-cyan-300 rounded-lg px-3 py-1.5 transition-colors cursor-pointer"
            >
              + {prompt}
            </button>
          ))}
        </div>
      </div>

      {/* Optional Location Preview */}
      <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-600" />
          <span>Location attached: <strong>{location.city}</strong></span>
        </div>
        <span className="text-[10px] font-mono text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded font-bold border border-emerald-200">
          ±{location.accuracyMeters}m GPS
        </span>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <button
          onClick={onCancel}
          className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
        >
          Back
        </button>

        <button
          onClick={onContinue}
          disabled={!textValue.trim()}
          className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            textValue.trim()
              ? 'bg-slate-900 hover:bg-slate-800 text-white shadow-md'
              : 'bg-slate-200 text-slate-400 cursor-not-allowed'
          }`}
        >
          <span>Continue to Location</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

    </div>
  );
};
