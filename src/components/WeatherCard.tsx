import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Cloud,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  RefreshCw,
  Sun,
  Wind,
} from 'lucide-react';
import type { WeatherConditionKind, WeatherData } from '../types/smartHome';

interface WeatherCardProps {
  weather: WeatherData;
  loading: boolean;
  usingGeolocation: boolean;
  onRefresh: () => void;
  onRequestLocation: () => void;
}

function WeatherConditionIcon({ kind, className }: { kind: WeatherConditionKind; className?: string }) {
  switch (kind) {
    case 'clear':
      return <Sun className={className} />;
    case 'partly-cloudy':
      return <CloudSun className={className} />;
    case 'cloudy':
      return <Cloud className={className} />;
    case 'rain':
      return <CloudRain className={className} />;
    case 'storm':
      return <CloudLightning className={className} />;
  }
}

function getUvLabel(uv: number): string {
  if (uv < 3) return 'Low';
  if (uv < 6) return 'Mod';
  if (uv < 8) return 'High';
  return 'Very High';
}

export const WeatherCard: React.FC<WeatherCardProps> = ({
  weather,
  loading,
  usingGeolocation,
  onRefresh,
  onRequestLocation,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (collapsed) {
    return (
      <div className="pointer-events-auto fixed top-[58px] left-4 z-20">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0d121b]/94 border border-slate-700/80 text-xs text-slate-100 hover:border-slate-500 shadow-lg transition-colors"
          title="Expand local weather forecast"
        >
          <WeatherConditionIcon kind={weather.conditionKind} className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span className="font-mono-tabular font-semibold">{weather.temperatureF.toFixed(0)}°F</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="font-mono-tabular text-slate-300">{weather.humidity}% RH</span>
          <span className="text-slate-500" aria-hidden="true">·</span>
          <span className="font-mono-tabular text-slate-300">{weather.windMph.toFixed(0)} mph</span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Local Weather Forecast"
      className="pointer-events-auto fixed top-[58px] left-4 z-20 w-[262px] rounded-xl bg-[#0d121b]/94 border border-slate-700/80 shadow-xl overflow-hidden"
    >
      {/* Header Row */}
      <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-[#111722]">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className={`w-3.5 h-3.5 shrink-0 ${usingGeolocation ? 'text-sky-400' : 'text-slate-400'}`} />
          <span className="text-[11px] font-medium text-slate-200 truncate">
            {weather.locationLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onRequestLocation}
            title="Use current GPS location"
            aria-label="Use current GPS location"
            className={`p-1 rounded hover:bg-slate-800 transition-colors ${
              usingGeolocation ? 'text-sky-400' : 'text-slate-400 hover:text-slate-100'
            }`}
          >
            <MapPin className="w-3 h-3" />
          </button>
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh weather"
            aria-label="Refresh weather"
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            title="Minimize weather card"
            aria-label="Minimize weather card"
            className="p-1 rounded text-slate-400 hover:text-slate-100 hover:bg-slate-800 transition-colors"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Temperature & Condition */}
      <div className="px-3 py-2.5 flex items-center justify-between gap-2">
        <div>
          <div className="flex items-baseline gap-1.5">
            <span className="font-mono-tabular text-2xl font-semibold text-slate-50 leading-none">
              {weather.temperatureF.toFixed(1)}°F
            </span>
            <span className="text-[11px] text-slate-400 font-mono-tabular">
              Feels {weather.feelsLikeF.toFixed(0)}°
            </span>
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-[11px] text-slate-300">
            <span>{weather.conditionLabel}</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-slate-400 font-mono-tabular">{weather.updatedAt}</span>
          </div>
        </div>

        <WeatherConditionIcon
          kind={weather.conditionKind}
          className="w-8 h-8 text-amber-300 shrink-0"
        />
      </div>

      {/* Humidity, Wind Speed, UV Index Grid */}
      <div className="grid grid-cols-3 divide-x divide-slate-800 border-t border-slate-800 bg-[#101620]">
        <div className="px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <Droplets className="w-3 h-3 text-sky-400" />
            <span>Humidity</span>
          </div>
          <div className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5">
            {weather.humidity}%
          </div>
        </div>

        <div className="px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <Wind className="w-3 h-3 text-cyan-400" />
            <span>Wind</span>
          </div>
          <div className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5">
            {weather.windMph.toFixed(1)} mph
          </div>
        </div>

        <div className="px-2.5 py-2">
          <div className="flex items-center gap-1 text-[10px] text-slate-400">
            <Sun className="w-3 h-3 text-amber-400" />
            <span>UV Index</span>
          </div>
          <div className="font-mono-tabular text-xs font-semibold text-slate-100 mt-0.5">
            {weather.uvIndex.toFixed(1)} <span className="text-[10px] font-normal text-slate-400">{getUvLabel(weather.uvIndex)}</span>
          </div>
        </div>
      </div>

      {/* 3-Day Mini Forecast */}
      <div className="grid grid-cols-3 divide-x divide-slate-800 border-t border-slate-800 px-1 py-1.5">
        {weather.forecast.map((day) => (
          <div key={day.label} className="flex flex-col items-center gap-0.5 px-1.5 py-0.5">
            <span className="text-[10px] text-slate-400">{day.label}</span>
            <WeatherConditionIcon kind={day.condition} className="w-3.5 h-3.5 text-slate-200 my-0.5" />
            <span className="font-mono-tabular text-[11px] text-slate-100">
              {day.highTemp}° <span className="text-slate-500">{day.lowTemp}°</span>
            </span>
          </div>
        ))}
      </div>
    </aside>
  );
};
