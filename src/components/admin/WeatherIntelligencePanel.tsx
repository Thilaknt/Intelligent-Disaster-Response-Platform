import React, { useState, useEffect } from 'react';
import { CloudRain, Wind, Thermometer, AlertTriangle, RefreshCw, CheckCircle, ShieldAlert } from 'lucide-react';
import { WeatherTelemetry, getCurrentWeather } from '../../lib/api/weather';

interface WeatherIntelligencePanelProps {
  latitude?: number;
  longitude?: number;
}

export const WeatherIntelligencePanel: React.FC<WeatherIntelligencePanelProps> = ({
  latitude = 13.2650,
  longitude = 76.4760
}) => {
  const [telemetry, setTelemetry] = useState<WeatherTelemetry | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadWeather = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getCurrentWeather(latitude, longitude);
      setTelemetry(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load weather telemetry');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWeather();
  }, [latitude, longitude]);

  if (loading && !telemetry) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 text-center text-slate-400">
        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-sky-400" />
        <p className="text-sm">Fetching Open-Meteo Weather Intelligence Telemetry...</p>
      </div>
    );
  }

  if (error && !telemetry) {
    return (
      <div className="bg-slate-900 border border-red-900/50 rounded-xl p-6 text-center text-red-400">
        <AlertTriangle className="w-6 h-6 mx-auto mb-2 text-red-500" />
        <p className="text-sm mb-3">{error}</p>
        <button
          onClick={loadWeather}
          className="px-3 py-1.5 bg-red-600/30 hover:bg-red-600/50 text-red-200 text-xs rounded-lg transition"
        >
          Retry Telemetry Fetch
        </button>
      </div>
    );
  }

  if (!telemetry) return null;

  const isElevated = telemetry.risk_level === 'ELEVATED' || telemetry.risk_level === 'HIGH';

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 text-slate-100 shadow-xl relative overflow-hidden">
      {/* Top Banner Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4 border-b border-slate-800 pb-3">
        <div className="flex items-center space-x-2.5">
          <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-bold text-sm tracking-wide text-white flex items-center gap-2">
              OPEN-METEO WEATHER INTELLIGENCE
              <span className="text-[10px] font-normal px-2 py-0.5 rounded bg-sky-950 text-sky-300 border border-sky-800">
                LIVE TELEMETRY
              </span>
            </h3>
            <p className="text-xs text-slate-400">{telemetry.location_name}</p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={loadWeather}
            disabled={loading}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition disabled:opacity-50"
            title="Refresh Live Telemetry"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <span className={`px-2.5 py-1 text-xs font-semibold rounded-full border ${
            telemetry.risk_level === 'HIGH'
              ? 'bg-red-500/20 text-red-300 border-red-500/30'
              : telemetry.risk_level === 'ELEVATED'
              ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
              : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
          }`}>
            {telemetry.risk_level} RISK
          </span>
        </div>
      </div>

      {/* Telemetry Metrics Grid */}
      <div className="grid grid-cols-3 gap-3 mb-4">
        {/* Temperature */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-3 flex items-center space-x-3">
          <div className="p-2 rounded-md bg-amber-500/10 text-amber-400">
            <Thermometer className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Temperature</span>
            <span className="text-base font-bold text-white">
              {telemetry.temperature} {telemetry.temperature_unit}
            </span>
          </div>
        </div>

        {/* Precipitation Rate */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-3 flex items-center space-x-3">
          <div className="p-2 rounded-md bg-blue-500/10 text-blue-400">
            <CloudRain className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Precipitation</span>
            <span className="text-base font-bold text-white">
              {telemetry.precipitation} {telemetry.precipitation_unit}
            </span>
          </div>
        </div>

        {/* Wind Speed */}
        <div className="bg-slate-800/60 border border-slate-700/50 rounded-lg p-3 flex items-center space-x-3">
          <div className="p-2 rounded-md bg-teal-500/10 text-teal-400">
            <Wind className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs text-slate-400 block">Wind Velocity</span>
            <span className="text-base font-bold text-white">
              {telemetry.wind_speed} {telemetry.wind_speed_unit}
            </span>
          </div>
        </div>
      </div>

      {/* Risk Advisory & Action Callout */}
      <div className={`p-3.5 rounded-lg border text-xs flex items-start space-x-3 ${
        isElevated
          ? 'bg-amber-950/40 border-amber-800/50 text-amber-200'
          : 'bg-slate-800/40 border-slate-700 text-slate-300'
      }`}>
        {isElevated ? (
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        ) : (
          <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
        )}
        <div>
          <p className="font-semibold text-white mb-1">
            Condition: {telemetry.weather_condition}
          </p>
          <p className="leading-relaxed text-slate-300">{telemetry.risk_advisory}</p>
          <div className="mt-2 text-[10px] text-slate-400 flex items-center justify-between">
            <span>Source: {telemetry.source}</span>
            <span>Refreshed: {new Date(telemetry.timestamp).toLocaleTimeString()}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
