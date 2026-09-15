import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Radio, MapPin, AlertCircle, ShieldAlert, CheckCircle2, ArrowRight } from 'lucide-react';
import { LocationData } from '../../types/emergency';

interface SOSActivationProps {
  location: LocationData;
  isActivated: boolean;
  onActivate: () => void;
  onContinue: () => void;
  onCancel: () => void;
}

export const SOSActivation: React.FC<SOSActivationProps> = ({
  location,
  isActivated,
  onActivate,
  onContinue,
  onCancel,
}) => {
  const [progress, setProgress] = useState<number>(0);
  const [isHolding, setIsHolding] = useState<boolean>(false);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

  const startHold = (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    if (isActivated || isHolding) return;

    setIsHolding(true);
    setProgress(0);

    const startTime = Date.now();
    const durationMs = 2000;

    intervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      const pct = Math.min(100, Math.floor((elapsed / durationMs) * 100));
      setProgress(pct);

      if (pct >= 100) {
        clearInterval(intervalRef.current!);
        setIsHolding(false);
        onActivate();
      }
    }, 30);
  };

  const endHold = (e?: React.SyntheticEvent) => {
    if (e) e.preventDefault();
    if (isActivated) return;
    setIsHolding(false);
    setProgress(0);
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (!isHolding && !isActivated) {
        startHold(e);
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === ' ' || e.key === 'Enter') {
      if (isHolding && !isActivated && progress < 100) {
        endHold(e);
      }
    }
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  return (
    <div className="bg-white rounded-3xl border border-red-200 p-6 sm:p-8 shadow-xl shadow-red-900/5 space-y-6">
      
      {/* Header Info */}
      <div className="flex items-center justify-between border-b border-red-100 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-red-100 text-red-600">
            <Radio className="w-5 h-5 animate-pulse" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              {isActivated ? 'Emergency Report Prepared' : 'Emergency Signal Ready'}
            </h3>
            <p className="text-xs text-slate-500 font-medium">
              High-priority broadcast channel activation
            </p>
          </div>
        </div>

        <span className="text-[10px] font-mono font-bold text-red-700 bg-red-50 border border-red-200 px-2.5 py-1 rounded">
          {isActivated ? 'READY FOR REVIEW' : 'PRESS & HOLD 2S GUARD'}
        </span>
      </div>

      {/* Location Attachment Notice */}
      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs text-slate-700 font-medium">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-cyan-600" />
          <span>Your current location will be attached to the incident:</span>
        </div>
        <span className="font-mono font-bold text-slate-900 bg-white px-2 py-0.5 rounded border border-slate-200">
          {location.city} (±{location.accuracyMeters}m)
        </span>
      </div>

      {/* SOS Press-and-Hold Interactive Control */}
      {!isActivated ? (
        <div className="flex flex-col items-center justify-center py-6 space-y-4 text-center">
          
          <div className="relative flex items-center justify-center w-36 h-36">
            
            {/* SVG Circular Progress Ring */}
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
              <circle
                cx="72"
                cy="72"
                r="64"
                stroke="currentColor"
                strokeWidth="8"
                className="text-slate-100"
                fill="none"
              />
              <circle
                cx="72"
                cy="72"
                r="64"
                stroke="currentColor"
                strokeWidth="8"
                className="text-red-600 transition-all duration-75"
                fill="none"
                strokeDasharray="402"
                strokeDashoffset={402 - (402 * progress) / 100}
                strokeLinecap="round"
              />
            </svg>

            {/* Inner Hold Button */}
            <button
              ref={buttonRef}
              onPointerDown={startHold}
              onPointerUp={endHold}
              onPointerLeave={endHold}
              onTouchStart={startHold}
              onTouchEnd={endHold}
              onKeyDown={handleKeyDown}
              onKeyUp={handleKeyUp}
              tabIndex={0}
              aria-label="Hold to activate emergency report"
              className={`w-28 h-28 rounded-full flex flex-col items-center justify-center text-white font-extrabold shadow-lg transition-all duration-200 select-none cursor-pointer focus:outline-hidden focus:ring-4 focus:ring-red-400/60 ${
                isHolding
                  ? 'bg-red-700 scale-95 ring-4 ring-red-400/40'
                  : 'bg-red-600 hover:bg-red-700 shadow-red-600/30'
              }`}
            >
              <ShieldAlert className="w-8 h-8 mb-1" />
              <span className="text-xs font-bold tracking-wider uppercase">
                {isHolding ? `${progress}%` : 'HOLD 2S'}
              </span>
            </button>
          </div>

          {/* Dynamic Helper Text */}
          <p className="text-xs font-bold text-slate-800">
            {isHolding
              ? progress > 70
                ? 'Activating emergency...'
                : 'Keep holding...'
              : 'Press and hold for 2 seconds (or Space / Enter key)'}
          </p>

          <p className="text-[11px] text-slate-500 max-w-sm font-normal">
            Safety guard prevents accidental triggers. Releasing early cancels signal preparation.
          </p>
        </div>
      ) : (
        /* Prepared Confirmation State */
        <div className="p-6 bg-slate-900 text-white rounded-2xl text-center space-y-4 shadow-md">
          <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-7 h-7" />
          </div>

          <div>
            <h4 className="text-lg font-bold text-white">
              Emergency Report Prepared
            </h4>
            <p className="text-xs text-slate-300 max-w-sm mx-auto mt-1">
              High-priority telemetry attached with high-precision GPS coordinates. Proceed to review before final broadcast.
            </p>
          </div>
        </div>
      )}

      {/* Safety Disclaimer Banner */}
      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-[11px] font-medium flex items-center gap-2">
        <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Prototype simulation — no real emergency service is contacted during this demonstration.</span>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center justify-between pt-2 border-t border-slate-100">
        <button
          onClick={onCancel}
          className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
        >
          Back to Methods
        </button>

        <button
          onClick={onContinue}
          disabled={!isActivated}
          className={`px-5 py-2.5 text-xs font-bold rounded-xl transition-all flex items-center gap-2 cursor-pointer ${
            isActivated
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
