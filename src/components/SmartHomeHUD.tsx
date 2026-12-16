import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Droplets,
  Flame,
  Home,
  Lamp,
  Lock,
  LockOpen,
  Mic,
  Minus,
  Moon,
  Plus,
  Power,
  Sun,
  Sunset,
  Thermometer,
  Tv,
  Waves,
  Warehouse,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BLUEPRINT_ROOMS,
  CAMERA_PRESETS,
  POOL_LIGHT_PRESETS,
  type CameraPresetId,
  type CutawayMode,
  type DevicesState,
  type DockTab,
  type EnergyHistoryPoint,
  type HvacMode,
  type HvacZoneId,
  type HvacZoneState,
  type LightingState,
  type PoolLightColorId,
  type PoolState,
  type PowerBreakdown,
  type TimeOfDay,
} from '../types/smartHome';

interface SmartHomeHUDProps {
  dockOpen: boolean;
  onToggleDock: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  cutawayMode: CutawayMode;
  onCutawayChange: (mode: CutawayMode) => void;
  timeOfDay: TimeOfDay;
  onTimeOfDayChange: (tod: TimeOfDay) => void;
  showThermal: boolean;
  onToggleThermal: () => void;
  showPins: boolean;
  onTogglePins: () => void;
  activeCamera: CameraPresetId;
  onSelectCamera: (id: CameraPresetId) => void;
  selectedRoomId: string | null;
  onSelectRoom: (roomId: string) => void;
  zones: Record<HvacZoneId, HvacZoneState>;
  onUpdateZoneTemp: (id: HvacZoneId, delta: number) => void;
  onUpdateZoneMode: (id: HvacZoneId, mode: HvacMode) => void;
  lighting: LightingState;
  onUpdateLighting: (key: keyof LightingState, val: number) => void;
  onApplyLightingPreset: (preset: 'all-on' | 'evening' | 'all-off') => void;
  pool: PoolState;
  onUpdatePool: (patch: Partial<PoolState>) => void;
  devices: DevicesState;
  onUpdateDevices: (patch: Partial<DevicesState>) => void;
  powerBreakdown: PowerBreakdown;
  energyHistory: EnergyHistoryPoint[];
  voiceOpen: boolean;
  voiceListening: boolean;
  onToggleVoice: () => void;
}

export const SmartHomeHUD: React.FC<SmartHomeHUDProps> = ({
  dockOpen,
  onToggleDock,
  activeTab,
  onTabChange,
  cutawayMode,
  onCutawayChange,
  timeOfDay,
  onTimeOfDayChange,
  showThermal,
  onToggleThermal,
  showPins,
  onTogglePins,
  activeCamera,
  onSelectCamera,
  selectedRoomId,
  onSelectRoom,
  zones,
  onUpdateZoneTemp,
  onUpdateZoneMode,
  lighting,
  onUpdateLighting,
  onApplyLightingPreset,
  pool,
  onUpdatePool,
  devices,
  onUpdateDevices,
  powerBreakdown,
  energyHistory,
  voiceOpen,
  voiceListening,
  onToggleVoice,
}) => {
  const [energyFilter, setEnergyFilter] = useState<'all' | 'hvac' | 'pool' | 'lighting'>('all');

  const avgIndoor = (
    (zones.living.currentTemp + zones.master.currentTemp + zones.east.currentTemp) /
    3
  ).toFixed(1);

  const isHeatingPool = pool.heaterOn && pool.currentTemp < pool.targetTemp - 0.15;
  const activePoolPreset = POOL_LIGHT_PRESETS.find((p) => p.id === pool.lightColor) ?? POOL_LIGHT_PRESETS[0];

  return (
    <>
      {/* Top Bar: Minimal Single-Row Header (solid rgba, zero backdrop-filter) */}
      <header className="pointer-events-auto fixed top-0 left-0 right-0 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-[#0c1017]/92 border-b border-slate-800/90">
        <div className="flex items-center gap-4 min-w-0">
          <span className="font-display text-sm font-semibold tracking-tight text-slate-50 whitespace-nowrap shrink-0">
            Starrett Residence
          </span>

          {/* Cutaway View Switcher */}
          <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-[#151b26] border border-slate-800">
            {([
              { id: 'cutaway', label: 'Cutaway' },
              { id: 'lifted', label: 'Lifted Roof' },
              { id: 'exterior', label: 'Exterior' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onCutawayChange(item.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  cutawayMode === item.id
                    ? 'bg-sky-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Thermal & 3D Status Pin Toggles */}
          <div className="hidden sm:flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleThermal}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showThermal
                  ? 'bg-amber-500/20 border-amber-400/60 text-amber-200'
                  : 'bg-[#151b26] border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Thermal Map
            </button>
            <button
              type="button"
              onClick={onTogglePins}
              className={`px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                showPins
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-[#151b26] border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              Status Pins
            </button>
          </div>
        </div>

        {/* Camera Presets + Quiet Tabular Telemetry */}
        <div className="flex items-center gap-3">
          <div className="hidden lg:flex items-center gap-1">
            {CAMERA_PRESETS.map((cam) => (
              <button
                key={cam.id}
                type="button"
                onClick={() => onSelectCamera(cam.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeCamera === cam.id
                    ? 'bg-slate-200 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-300 font-mono-tabular whitespace-nowrap shrink-0 pl-2 border-l border-slate-800">
            <span>{avgIndoor}°F Home</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className={pool.heaterOn ? 'text-amber-300' : 'text-cyan-300'}>
              {pool.currentTemp.toFixed(1)}°F Pool
            </span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => {
                onTabChange('energy');
                if (!dockOpen) onToggleDock();
              }}
              className="text-slate-200 hover:text-sky-300 transition-colors"
              title="Open Energy Analytics"
            >
              {powerBreakdown.totalKw.toFixed(1)} kW
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleVoice}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              voiceListening
                ? 'bg-rose-500 border-rose-400 text-white'
                : voiceOpen
                  ? 'bg-sky-500/20 border-sky-400/60 text-sky-200'
                  : 'bg-[#151b26] border-slate-800 text-slate-200 hover:text-white hover:border-slate-600'
            }`}
            title="Voice Control Assistant"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{voiceListening ? 'Listening' : 'Voice'}</span>
          </button>
        </div>
      </header>

      {/* Collapsible Bottom Control Dock (Zero Mid-Viewport Obstruction) */}
      <div
        className={`pointer-events-auto fixed bottom-4 left-1/2 z-20 w-[min(960px,95vw)] -translate-x-1/2 transition-transform duration-200 ease-out ${
          dockOpen ? 'translate-y-0' : 'translate-y-[calc(100%-34px)]'
        }`}
      >
        {/* Top Drawer Handle */}
        <div className="flex justify-center">
          <button
            type="button"
            onClick={onToggleDock}
            className="flex items-center gap-1.5 px-3.5 py-1 rounded-t-lg bg-[#0d121b]/95 border border-b-0 border-slate-700/80 text-xs font-medium text-slate-200 hover:text-white transition-colors"
            title="Toggle Control Dock (H)"
          >
            {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            <span>{dockOpen ? 'Hide Controls' : 'Show Smart Controls'}</span>
          </button>
        </div>

        {/* Main Solid Dark Slate Dock Body */}
        <div className="rounded-xl bg-[#0d121b]/95 border border-slate-700/80 shadow-2xl overflow-hidden">
          {/* Dock Tab Strip + Quick Time-of-Day */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-slate-800 bg-[#111722]">
            <div className="flex items-center gap-1">
              {([
                { id: 'pool', label: 'Pool & Backyard', icon: Waves },
                { id: 'climate', label: 'Climate Zones', icon: Thermometer },
                { id: 'lighting', label: 'Lighting', icon: Lamp },
                { id: 'energy', label: 'Energy', icon: Zap },
                { id: 'rooms', label: 'Rooms & Devices', icon: Home },
              ] as const).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Atmosphere / Time of Day Selector */}
            <div className="flex items-center gap-1">
              {([
                { id: 'day', label: 'Day', icon: Sun },
                { id: 'sunset', label: 'Sunset', icon: Sunset },
                { id: 'twilight', label: 'Twilight', icon: Moon },
                { id: 'night', label: 'Night', icon: Moon },
              ] as const).map((tod) => {
                const Icon = tod.icon;
                return (
                  <button
                    key={tod.id}
                    type="button"
                    onClick={() => onTimeOfDayChange(tod.id)}
                    className={`flex items-center gap-1 px-2 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      timeOfDay === tod.id
                        ? 'bg-slate-200 text-slate-950'
                        : 'text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{tod.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Active Tab Content */}
          <div className="p-3.5">
            {activeTab === 'pool' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {/* 1. Pool Pump & Waterfall Scuppers */}
                <div className="flex flex-col justify-between gap-2.5 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Waves className="w-4 h-4 text-cyan-400" />
                      <span className="text-xs font-semibold text-slate-100">Pool Pump & Waterfalls</span>
                    </div>
                    <span className={`font-mono-tabular text-[11px] font-medium ${pool.pumpOn ? 'text-emerald-400' : 'text-slate-400'}`}>
                      {pool.pumpOn ? `${pool.pumpRpm} RPM · Active` : 'Standby'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUpdatePool({ pumpOn: !pool.pumpOn, pumpRpm: !pool.pumpOn ? 2450 : 0 })}
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        pool.pumpOn
                          ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                      <span>{pool.pumpOn ? 'Pump On' : 'Pump Off'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onUpdatePool({
                          pumpOn: pool.waterfallOn ? pool.pumpOn : true,
                          pumpRpm: pool.waterfallOn ? pool.pumpRpm : 2750,
                          waterfallOn: !pool.waterfallOn,
                        })
                      }
                      className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold transition-colors ${
                        pool.pumpOn && pool.waterfallOn
                          ? 'bg-cyan-500 text-slate-950 hover:bg-cyan-400'
                          : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                      }`}
                    >
                      <Droplets className="w-3.5 h-3.5" />
                      <span>{pool.pumpOn && pool.waterfallOn ? 'Scuppers On' : 'Scuppers Off'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800/80">
                    <button
                      type="button"
                      onClick={() => onUpdatePool({ cleanerActive: !pool.cleanerActive })}
                      className={`text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${
                        pool.cleanerActive
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      Dolphin Cleaner: {pool.cleanerActive ? 'Patrolling' : 'Docked'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdatePool({ pavilionTvOn: !pool.pavilionTvOn })}
                      className={`flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-md transition-colors ${
                        pool.pavilionTvOn
                          ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/40'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Tv className="w-3 h-3" />
                      <span>TV {pool.pavilionTvOn ? 'On' : 'Off'}</span>
                    </button>
                  </div>
                </div>

                {/* 2. Pool Heater & Temperature Control */}
                <div className="flex flex-col justify-between gap-2.5 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Flame className={`w-4 h-4 ${isHeatingPool ? 'text-orange-400' : 'text-slate-400'}`} />
                      <span className="text-xs font-semibold text-slate-100">Pool & Spa Heater</span>
                    </div>
                    <span
                      className={`font-mono-tabular text-[11px] font-medium ${
                        !pool.heaterOn
                          ? 'text-slate-400'
                          : isHeatingPool
                            ? 'text-orange-400'
                            : 'text-cyan-400'
                      }`}
                    >
                      {!pool.heaterOn ? 'Heater Off' : isHeatingPool ? 'Heating Active' : 'At Target'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="text-[11px] text-slate-400">Water / Target</div>
                      <div className="font-mono-tabular text-base font-semibold text-slate-50">
                        {pool.currentTemp.toFixed(1)}°F{' '}
                        <span className="text-slate-500 text-xs">/ {pool.targetTemp}°F</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Decrease pool target temperature"
                        onClick={() => onUpdatePool({ targetTemp: Math.max(72, pool.targetTemp - 1) })}
                        className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Increase pool target temperature"
                        onClick={() => onUpdatePool({ targetTemp: Math.min(104, pool.targetTemp + 1) })}
                        className="w-8 h-8 flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdatePool({ heaterOn: !pool.heaterOn })}
                        className={`px-3 h-8 rounded-md text-xs font-semibold transition-colors ${
                          pool.heaterOn
                            ? 'bg-orange-500 text-slate-950 hover:bg-orange-400'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {pool.heaterOn ? 'On' : 'Off'}
                      </button>
                    </div>
                  </div>

                  <input
                    type="range"
                    min={72}
                    max={104}
                    value={pool.targetTemp}
                    onChange={(e) => onUpdatePool({ targetTemp: Number(e.target.value), heaterOn: true })}
                    className="hud-slider w-full"
                    aria-label="Pool heater target temperature"
                  />
                </div>

                {/* 3. Underwater RGBW Pool Lights */}
                <div className="flex flex-col justify-between gap-2.5 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3 h-3 rounded-sm"
                        style={{ backgroundColor: pool.lightsOn ? activePoolPreset.hex : '#475569' }}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold text-slate-100">Pool LED Lights</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onUpdatePool({ lightsOn: !pool.lightsOn })}
                      className={`px-2.5 py-0.5 rounded-md text-[11px] font-semibold transition-colors ${
                        pool.lightsOn
                          ? 'bg-sky-500 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {pool.lightsOn ? `${activePoolPreset.label}` : 'Lights Off'}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-1.5">
                    {POOL_LIGHT_PRESETS.map((preset) => {
                      const selected = pool.lightColor === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          title={preset.label}
                          aria-label={`Set pool lights to ${preset.label}`}
                          onClick={() => onUpdatePool({ lightColor: preset.id as PoolLightColorId, lightsOn: true })}
                          className={`flex-1 h-7 rounded-md border transition-transform ${
                            selected && pool.lightsOn
                              ? 'border-white scale-105'
                              : 'border-slate-700 opacity-85 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-slate-400 whitespace-nowrap">Output</span>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={pool.lightBrightness}
                      onChange={(e) => onUpdatePool({ lightBrightness: Number(e.target.value), lightsOn: true })}
                      className="hud-slider flex-1"
                      aria-label="Pool light brightness"
                    />
                    <span className="font-mono-tabular text-[11px] text-slate-200 w-9 text-right">
                      {pool.lightsOn ? `${pool.lightBrightness}%` : '0%'}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'climate' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {(['living', 'master', 'east'] as HvacZoneId[]).map((zId) => {
                  const z = zones[zId];
                  const stateColor =
                    z.activeState === 'cooling'
                      ? 'text-sky-400'
                      : z.activeState === 'heating'
                        ? 'text-orange-400'
                        : 'text-emerald-400';

                  return (
                    <div key={z.id} className="flex flex-col gap-2.5 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-slate-100">{z.name}</div>
                          <div className="text-[11px] text-slate-400">{z.roomsLabel}</div>
                        </div>
                        <span className={`font-mono-tabular text-[11px] font-medium capitalize ${stateColor}`}>
                          {z.activeState} · {z.humidity}% RH
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="font-mono-tabular text-base font-semibold text-slate-50">
                          {z.currentTemp.toFixed(1)}°F{' '}
                          <span className="text-xs text-slate-400">→ {z.targetTemp}°F</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onUpdateZoneTemp(z.id, -1)}
                            className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100"
                            aria-label={`Decrease ${z.name} target temperature`}
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onUpdateZoneTemp(z.id, 1)}
                            className="w-7 h-7 flex items-center justify-center rounded-md bg-slate-800 hover:bg-slate-700 text-slate-100"
                            aria-label={`Increase ${z.name} target temperature`}
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-4 gap-1">
                        {(['cool', 'heat', 'auto', 'off'] as HvacMode[]).map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => onUpdateZoneMode(z.id, m)}
                            className={`py-1 rounded text-[11px] font-medium capitalize transition-colors ${
                              z.mode === m
                                ? 'bg-sky-500 text-slate-950 font-semibold'
                                : 'bg-slate-800/80 text-slate-300 hover:text-white'
                            }`}
                          >
                            {m}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {activeTab === 'lighting' && (
              <div className="space-y-3">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-2.5">
                  {([
                    { key: 'living', label: 'Living & Entry' },
                    { key: 'kitchen', label: 'Kitchen & Breakfast' },
                    { key: 'master', label: 'Master Suite & Bath' },
                    { key: 'eastWing', label: 'Study, Dining & Beds 2–3' },
                    { key: 'exterior', label: 'Front & Back Porch' },
                    { key: 'pavilion', label: 'Pool Pavilion' },
                  ] as const).map((item) => (
                    <div key={item.key} className="flex flex-col gap-1 p-2.5 rounded-lg bg-[#141b27] border border-slate-800">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200 truncate">{item.label}</span>
                        <span className="font-mono-tabular text-sky-300">{lighting[item.key]}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={lighting[item.key]}
                        onChange={(e) => onUpdateLighting(item.key, Number(e.target.value))}
                        className="hud-slider w-full"
                        aria-label={`${item.label} dimmer`}
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between pt-1">
                  <span className="text-xs text-slate-400">Quick Lighting Scenes</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onApplyLightingPreset('all-on')}
                      className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-100"
                    >
                      All On (100%)
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyLightingPreset('evening')}
                      className="px-3 py-1 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-xs font-medium text-amber-200"
                    >
                      Evening Warmth
                    </button>
                    <button
                      type="button"
                      onClick={() => onApplyLightingPreset('all-off')}
                      className="px-3 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300"
                    >
                      All Off
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'rooms' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
                {/* Interactive Architectural Devices */}
                <div className="md:col-span-4 flex flex-col gap-2 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <span className="text-xs font-semibold text-slate-200">Home Devices</span>
                  <button
                    type="button"
                    onClick={() => onUpdateDevices({ fireplaceOn: !devices.fireplaceOn })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      devices.fireplaceOn
                        ? 'bg-orange-500/20 border border-orange-400/50 text-orange-200'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Flame className="w-3.5 h-3.5" />
                      Living Gas Fireplace
                    </span>
                    <span className="font-mono-tabular">{devices.fireplaceOn ? 'Lit' : 'Off'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateDevices({ garageDoorOpen: !devices.garageDoorOpen })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      devices.garageDoorOpen
                        ? 'bg-amber-500/20 border border-amber-400/50 text-amber-200'
                        : 'bg-slate-800 text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <Warehouse className="w-3.5 h-3.5" />
                      16&apos;×7&apos; Garage Door
                    </span>
                    <span className="font-mono-tabular">{devices.garageDoorOpen ? 'Open' : 'Closed'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onUpdateDevices({ frontDoorLocked: !devices.frontDoorLocked })}
                    className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-colors ${
                      devices.frontDoorLocked
                        ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-200'
                        : 'bg-rose-500/20 border border-rose-400/50 text-rose-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {devices.frontDoorLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                      Front Entry Lock
                    </span>
                    <span className="font-mono-tabular">{devices.frontDoorLocked ? 'Locked' : 'Unlocked'}</span>
                  </button>
                </div>

                {/* Blueprint Room Explorer */}
                <div className="md:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BLUEPRINT_ROOMS.map((rm) => {
                    const active = selectedRoomId === rm.id;
                    return (
                      <button
                        key={rm.id}
                        type="button"
                        onClick={() => onSelectRoom(rm.id)}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'bg-sky-500/18 border-sky-400 text-white'
                            : 'bg-[#141b27] border-slate-800 text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="text-xs font-semibold truncate">{rm.name}</div>
                        <div className="font-mono-tabular text-[11px] text-slate-400 truncate mt-0.5">
                          {rm.dimensions}
                        </div>
                        <div className="text-[10px] text-slate-500 truncate">{rm.ceiling}</div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {activeTab === 'energy' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-stretch">
                {/* Left Column: Live Power Breakdown by System */}
                <div className="md:col-span-4 flex flex-col justify-between p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <div className="flex items-baseline justify-between pb-2 border-b border-slate-800">
                    <div>
                      <div className="text-[11px] text-slate-400">Live Whole-Home Draw</div>
                      <div className="font-mono-tabular text-xl font-semibold text-slate-50">
                        {powerBreakdown.totalKw.toFixed(2)} <span className="text-xs font-normal text-slate-400">kW</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-slate-400">Est. Rate</div>
                      <div className="font-mono-tabular text-xs font-medium text-emerald-400">
                        ${(powerBreakdown.totalKw * 0.14).toFixed(2)}/hr
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 py-2">
                    {[
                      {
                        id: 'hvac' as const,
                        label: 'HVAC Zones',
                        kw: powerBreakdown.hvacKw,
                        color: '#38bdf8',
                      },
                      {
                        id: 'pool' as const,
                        label: 'Pool Equipment',
                        kw: powerBreakdown.poolKw,
                        color: '#06d6d0',
                      },
                      {
                        id: 'lighting' as const,
                        label: 'Home & Pool Lighting',
                        kw: powerBreakdown.lightingKw,
                        color: '#f59e0b',
                      },
                    ].map((row) => {
                      const pct = powerBreakdown.totalKw > 0 ? Math.round((row.kw / powerBreakdown.totalKw) * 100) : 0;
                      return (
                        <div key={row.id} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="flex items-center gap-2 text-slate-200">
                              <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: row.color }} aria-hidden="true" />
                              <span>{row.label}</span>
                            </span>
                            <span className="font-mono-tabular text-slate-100">
                              {row.kw.toFixed(2)} kW <span className="text-slate-500">({pct}%)</span>
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${Math.min(100, pct)}%`, backgroundColor: row.color }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-800 text-[11px] text-slate-400">
                    <span>Base Standby</span>
                    <span className="font-mono-tabular text-slate-300">{powerBreakdown.standbyKw.toFixed(2)} kW</span>
                  </div>
                </div>

                {/* Right Column: Recharts Real-Time Stacked Area Timeline */}
                <div className="md:col-span-8 flex flex-col gap-2 p-3 rounded-lg bg-[#141b27] border border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-100">
                      Real-Time Power Usage Over Time (kW)
                    </span>
                    <div className="flex items-center gap-1">
                      {([
                        { id: 'all', label: 'All Loads' },
                        { id: 'hvac', label: 'HVAC' },
                        { id: 'pool', label: 'Pool' },
                        { id: 'lighting', label: 'Lighting' },
                      ] as const).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setEnergyFilter(f.id)}
                          className={`px-2 py-0.5 rounded text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                            energyFilter === f.id
                              ? 'bg-slate-200 text-slate-950'
                              : 'text-slate-400 hover:text-slate-100'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="w-full h-[148px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={energyHistory} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                        <defs>
                          <linearGradient id="gradHvac" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id="gradPool" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#06d6d0" stopOpacity={0.55} />
                            <stop offset="95%" stopColor="#06d6d0" stopOpacity={0.05} />
                          </linearGradient>
                          <linearGradient id="gradLighting" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.6} />
                            <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.05} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" vertical={false} />
                        <XAxis
                          dataKey="time"
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={{ stroke: 'rgba(148,163,184,0.2)' }}
                          tickLine={false}
                          minTickGap={22}
                        />
                        <YAxis
                          tick={{ fill: '#94a3b8', fontSize: 10 }}
                          axisLine={false}
                          tickLine={false}
                          unit="kW"
                          width={48}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: '#0b0e14',
                            borderColor: 'rgba(148,163,184,0.25)',
                            borderRadius: '8px',
                            fontSize: '11px',
                            color: '#f1f5f9',
                          }}
                          formatter={(value, name) => [`${Number(value ?? 0).toFixed(2)} kW`, String(name)]}
                        />
                        {(energyFilter === 'all' || energyFilter === 'lighting') && (
                          <Area
                            type="monotone"
                            dataKey="lightingKw"
                            name="Lighting"
                            stackId={energyFilter === 'all' ? '1' : undefined}
                            stroke="#f59e0b"
                            strokeWidth={1.8}
                            fill="url(#gradLighting)"
                            isAnimationActive={false}
                          />
                        )}
                        {(energyFilter === 'all' || energyFilter === 'pool') && (
                          <Area
                            type="monotone"
                            dataKey="poolKw"
                            name="Pool Equipment"
                            stackId={energyFilter === 'all' ? '1' : undefined}
                            stroke="#06d6d0"
                            strokeWidth={1.8}
                            fill="url(#gradPool)"
                            isAnimationActive={false}
                          />
                        )}
                        {(energyFilter === 'all' || energyFilter === 'hvac') && (
                          <Area
                            type="monotone"
                            dataKey="hvacKw"
                            name="HVAC"
                            stackId={energyFilter === 'all' ? '1' : undefined}
                            stroke="#38bdf8"
                            strokeWidth={1.8}
                            fill="url(#gradHvac)"
                            isAnimationActive={false}
                          />
                        )}
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
