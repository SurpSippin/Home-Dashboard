import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SceneViewport, type ScenePinConfig } from './components/SceneViewport';
import { SmartHomeHUD } from './components/SmartHomeHUD';
import { WeatherCard } from './components/WeatherCard';
import { VoiceControlDrawer } from './components/VoiceControlDrawer';
import { useLocalWeather } from './hooks/useLocalWeather';
import { useVoiceControl } from './hooks/useVoiceControl';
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
  type PoolState,
  type PowerBreakdown,
  type TimeOfDay,
} from './types/smartHome';

const INITIAL_ZONES: Record<HvacZoneId, HvacZoneState> = {
  living: {
    id: 'living',
    name: 'Zone 1 · Living & Kitchen',
    roomsLabel: 'Living, Kitchen, Breakfast',
    currentTemp: 71.4,
    targetTemp: 71,
    humidity: 46,
    mode: 'cool',
    activeState: 'idle',
  },
  master: {
    id: 'master',
    name: 'Zone 2 · Master Suite',
    roomsLabel: 'Master Bedroom, Bath & Closets',
    currentTemp: 70.2,
    targetTemp: 69,
    humidity: 44,
    mode: 'cool',
    activeState: 'cooling',
  },
  east: {
    id: 'east',
    name: 'Zone 3 · East Wing & Study',
    roomsLabel: 'Study, Dining, Bed 2 & Bed 3',
    currentTemp: 72.1,
    targetTemp: 72,
    humidity: 47,
    mode: 'auto',
    activeState: 'idle',
  },
};

export default function App() {
  const { weather, loading: weatherLoading, usingGeolocation, requestMyLocation, refresh: refreshWeather } =
    useLocalWeather();
  const [dockOpen, setDockOpen] = useState(true);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DockTab>('pool');
  const [cutawayMode, setCutawayMode] = useState<CutawayMode>('cutaway');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('twilight');
  const [showThermal, setShowThermal] = useState(false);
  const [showPins, setShowPins] = useState(true);
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>('overview');
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [cameraRequest, setCameraRequest] = useState<{
    id: CameraPresetId;
    position: [number, number, number];
    target: [number, number, number];
    seq: number;
  } | null>(null);

  const [zones, setZones] = useState<Record<HvacZoneId, HvacZoneState>>(INITIAL_ZONES);
  const [lighting, setLighting] = useState<LightingState>({
    living: 85,
    kitchen: 90,
    master: 65,
    eastWing: 70,
    exterior: 90,
    pavilion: 85,
  });

  const [pool, setPool] = useState<PoolState>({
    pumpOn: true,
    pumpRpm: 2450,
    waterfallOn: true,
    heaterOn: true,
    currentTemp: 82.6,
    targetTemp: 86,
    lightsOn: true,
    lightColor: 'aqua',
    lightBrightness: 90,
    cleanerActive: true,
    pavilionTvOn: true,
  });

  const [devices, setDevices] = useState<DevicesState>({
    garageDoorOpen: false,
    fireplaceOn: true,
    frontDoorLocked: true,
  });

  // Keyboard shortcut 'H' to toggle dock (Zen mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Real-time simulated HVAC + Pool Heater thermal loop
  useEffect(() => {
    const timer = window.setInterval(() => {
      setZones((prev) => {
        const next = { ...prev };
        (['living', 'master', 'east'] as HvacZoneId[]).forEach((id) => {
          const z = prev[id];
          let nextTemp = z.currentTemp;
          let activeState: HvacZoneState['activeState'] = 'idle';

          if (z.mode === 'cool' || z.mode === 'auto') {
            if (z.currentTemp > z.targetTemp + 0.3) {
              activeState = 'cooling';
              nextTemp = Math.max(z.targetTemp, z.currentTemp - 0.12);
            } else if (z.mode === 'auto' && z.currentTemp < z.targetTemp - 0.3) {
              activeState = 'heating';
              nextTemp = Math.min(z.targetTemp, z.currentTemp + 0.12);
            } else {
              nextTemp = z.currentTemp + (Math.random() - 0.45) * 0.04;
            }
          } else if (z.mode === 'heat') {
            if (z.currentTemp < z.targetTemp - 0.3) {
              activeState = 'heating';
              nextTemp = Math.min(z.targetTemp, z.currentTemp + 0.12);
            } else {
              nextTemp = z.currentTemp - 0.02;
            }
          } else {
            nextTemp = z.currentTemp + 0.02;
          }

          next[id] = {
            ...z,
            currentTemp: Number(nextTemp.toFixed(1)),
            activeState,
          };
        });
        return next;
      });

      setPool((prev) => {
        let nextTemp = prev.currentTemp;
        if (prev.heaterOn && prev.pumpOn) {
          if (prev.currentTemp < prev.targetTemp) {
            nextTemp = Math.min(prev.targetTemp, prev.currentTemp + 0.08);
          } else if (prev.currentTemp > prev.targetTemp + 0.2) {
            nextTemp = Math.max(prev.targetTemp, prev.currentTemp - 0.04);
          }
        } else {
          // Gradual ambient cooling when heater off
          nextTemp = Math.max(74.0, prev.currentTemp - 0.02);
        }
        if (Math.abs(nextTemp - prev.currentTemp) < 0.005) return prev;
        return { ...prev, currentTemp: Number(nextTemp.toFixed(1)) };
      });
    }, 1400);

    return () => window.clearInterval(timer);
  }, []);

  const handleSelectCamera = useCallback((id: CameraPresetId) => {
    const preset = CAMERA_PRESETS.find((c) => c.id === id);
    if (!preset) return;
    setActiveCamera(id);
    setCameraRequest((prev) => ({
      id,
      position: preset.position,
      target: preset.target,
      seq: (prev?.seq ?? 0) + 1,
    }));
  }, []);

  const handleSelectRoom = useCallback((roomId: string) => {
    const room = BLUEPRINT_ROOMS.find((r) => r.id === roomId);
    if (!room) return;
    setSelectedRoomId(roomId);
    setCameraRequest((prev) => ({
      id: activeCamera,
      position: room.cameraOffset,
      target: room.center,
      seq: (prev?.seq ?? 0) + 1,
    }));
    if (room.id === 'pool' || room.id === 'pavilion') {
      setActiveTab('pool');
    } else if (room.zone === 'garage') {
      setActiveTab('rooms');
    } else {
      setActiveTab('climate');
    }
    setDockOpen(true);
  }, [activeCamera]);

  const handleUpdateZoneTemp = useCallback((id: HvacZoneId, delta: number) => {
    setZones((prev) => {
      const targetTemp = Math.min(82, Math.max(62, prev[id].targetTemp + delta));
      return {
        ...prev,
        [id]: { ...prev[id], targetTemp },
      };
    });
  }, []);

  const handleUpdateZoneMode = useCallback((id: HvacZoneId, mode: HvacMode) => {
    setZones((prev) => ({
      ...prev,
      [id]: { ...prev[id], mode },
    }));
  }, []);

  const handleUpdateLighting = useCallback((key: keyof LightingState, val: number) => {
    setLighting((prev) => ({ ...prev, [key]: val }));
  }, []);

  const handleApplyLightingPreset = useCallback((preset: 'all-on' | 'evening' | 'all-off') => {
    if (preset === 'all-on') {
      setLighting({ living: 100, kitchen: 100, master: 100, eastWing: 100, exterior: 100, pavilion: 100 });
    } else if (preset === 'evening') {
      setLighting({ living: 75, kitchen: 60, master: 45, eastWing: 40, exterior: 90, pavilion: 90 });
      setTimeOfDay('twilight');
    } else {
      setLighting({ living: 0, kitchen: 0, master: 0, eastWing: 0, exterior: 0, pavilion: 0 });
    }
  }, []);

  const handleUpdatePool = useCallback((patch: Partial<PoolState>) => {
    setPool((prev) => {
      const next = { ...prev, ...patch };
      if (patch.pumpOn === false) {
        next.pumpRpm = 0;
      }
      return next;
    });
  }, []);

  const handleUpdateDevices = useCallback((patch: Partial<DevicesState>) => {
    setDevices((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSetZoneTarget = useCallback((id: HvacZoneId, temp: number) => {
    setZones((prev) => ({
      ...prev,
      [id]: { ...prev[id], targetTemp: Math.min(82, Math.max(62, temp)) },
    }));
  }, []);

  const voice = useVoiceControl({
    onUpdatePool: handleUpdatePool,
    onSetZoneTarget: handleSetZoneTarget,
    onSetZoneMode: handleUpdateZoneMode,
    onUpdateLighting: handleUpdateLighting,
    onApplyLightingPreset: handleApplyLightingPreset,
    onUpdateDevices: handleUpdateDevices,
    onCutawayChange: setCutawayMode,
    onTimeOfDayChange: setTimeOfDay,
    onSelectCamera: handleSelectCamera,
    onSelectRoom: handleSelectRoom,
    onTabChange: setActiveTab,
    onSetThermal: setShowThermal,
    onSetPins: setShowPins,
    onSetDockOpen: setDockOpen,
  });

  // Live 3D Device Status Pins mapped to physical architectural coordinates
  const pins = useMemo<ScenePinConfig[]>(() => {
    const activePoolPreset = POOL_LIGHT_PRESETS.find((p) => p.id === pool.lightColor) ?? POOL_LIGHT_PRESETS[0];
    const isHeating = pool.heaterOn && pool.pumpOn && pool.currentTemp < pool.targetTemp - 0.15;

    return [
      {
        id: 'pool-pump',
        worldPos: [-11.4, 1.35, -9.2],
        label: 'Pool Pump',
        detail: pool.pumpOn ? `${pool.pumpRpm} RPM` : 'Off',
        active: pool.pumpOn,
        accentHex: '#10b981',
        kind: 'pool-pump',
      },
      {
        id: 'pool-heater',
        worldPos: [-4.6, 1.0, -12.6],
        label: 'Heater',
        detail: pool.heaterOn ? `${pool.currentTemp.toFixed(0)}→${pool.targetTemp}°F` : 'Off',
        active: pool.heaterOn,
        accentHex: isHeating ? '#f97316' : '#06b6d4',
        kind: 'pool-heater',
      },
      {
        id: 'pool-lights',
        worldPos: [-0.8, 0.9, -11.3],
        label: 'Pool LED',
        detail: pool.lightsOn ? activePoolPreset.label.split(' ')[1] : 'Off',
        active: pool.lightsOn,
        accentHex: activePoolPreset.hex,
        kind: 'pool-lights',
      },
      {
        id: 'pavilion-tv',
        worldPos: [-9.8, 2.35, -11.3],
        label: 'Pavilion TV',
        detail: pool.pavilionTvOn ? 'On' : 'Off',
        active: pool.pavilionTvOn,
        accentHex: '#818cf8',
        kind: 'pavilion-tv',
      },
      {
        id: 'fireplace',
        worldPos: [-1.8, 1.8, -4.45],
        label: 'Fireplace',
        detail: devices.fireplaceOn ? 'Lit' : 'Off',
        active: devices.fireplaceOn,
        accentHex: '#f97316',
        kind: 'fireplace',
      },
      {
        id: 'thermostat',
        worldPos: [0.4, 2.2, 0.2],
        label: 'Climate',
        detail: `${zones.living.currentTemp.toFixed(0)}°F`,
        active: zones.living.activeState !== 'idle',
        accentHex: zones.living.activeState === 'cooling' ? '#38bdf8' : '#10b981',
        kind: 'thermostat',
      },
      {
        id: 'garage',
        worldPos: [10.5, 2.1, -3.4],
        label: 'Garage',
        detail: devices.garageDoorOpen ? 'Open' : 'Closed',
        active: devices.garageDoorOpen,
        accentHex: '#f59e0b',
        kind: 'garage',
      },
      {
        id: 'front-lock',
        worldPos: [-2.05, 2.1, 5.4],
        label: 'Front Lock',
        detail: devices.frontDoorLocked ? 'Locked' : 'Unlocked',
        active: devices.frontDoorLocked,
        accentHex: devices.frontDoorLocked ? '#10b981' : '#f43f5e',
        kind: 'front-lock',
      },
    ];
  }, [pool, devices, zones]);

  const handlePinClick = useCallback((pin: ScenePinConfig) => {
    setDockOpen(true);
    switch (pin.kind) {
      case 'pool-pump':
        setActiveTab('pool');
        handleUpdatePool({ pumpOn: !pool.pumpOn, pumpRpm: !pool.pumpOn ? 2450 : 0 });
        break;
      case 'pool-heater':
        setActiveTab('pool');
        handleUpdatePool({ heaterOn: !pool.heaterOn });
        break;
      case 'pool-lights':
        setActiveTab('pool');
        handleUpdatePool({ lightsOn: !pool.lightsOn });
        break;
      case 'pavilion-tv':
        setActiveTab('pool');
        handleUpdatePool({ pavilionTvOn: !pool.pavilionTvOn });
        break;
      case 'fireplace':
        setActiveTab('rooms');
        handleUpdateDevices({ fireplaceOn: !devices.fireplaceOn });
        break;
      case 'garage':
        setActiveTab('rooms');
        handleUpdateDevices({ garageDoorOpen: !devices.garageDoorOpen });
        break;
      case 'front-lock':
        setActiveTab('rooms');
        handleUpdateDevices({ frontDoorLocked: !devices.frontDoorLocked });
        break;
      case 'thermostat':
        setActiveTab('climate');
        break;
    }
  }, [pool.pumpOn, pool.heaterOn, pool.lightsOn, pool.pavilionTvOn, devices.fireplaceOn, devices.garageDoorOpen, devices.frontDoorLocked, handleUpdatePool, handleUpdateDevices]);

  // Live kW power breakdown by HVAC, Pool Equipment, and Lighting
  const powerBreakdown = useMemo<PowerBreakdown>(() => {
    let hvacKw = 0;
    (['living', 'master', 'east'] as HvacZoneId[]).forEach((id) => {
      if (zones[id].activeState !== 'idle') hvacKw += 1.45;
      else if (zones[id].mode !== 'off') hvacKw += 0.06;
    });

    let poolKw = 0;
    if (pool.pumpOn) poolKw += (pool.pumpRpm / 3450) * 1.18;
    if (pool.heaterOn && pool.pumpOn && pool.currentTemp < pool.targetTemp) poolKw += 1.85;
    else if (pool.heaterOn && pool.pumpOn) poolKw += 0.14;
    if (pool.cleanerActive) poolKw += 0.12;
    if (pool.pavilionTvOn) poolKw += 0.18;

    const avgLights =
      (lighting.living + lighting.kitchen + lighting.master + lighting.eastWing + lighting.exterior + lighting.pavilion) /
      600;
    const poolLightKw = pool.lightsOn ? (pool.lightBrightness / 100) * 0.18 : 0;
    const lightingKw = avgLights * 0.65 + poolLightKw;
    const standbyKw = 0.35;

    const r = (v: number) => Number(v.toFixed(2));
    return {
      hvacKw: r(hvacKw),
      poolKw: r(poolKw),
      lightingKw: r(lightingKw),
      standbyKw,
      totalKw: r(hvacKw + poolKw + lightingKw + standbyKw),
    };
  }, [zones, pool, lighting]);

  const powerBreakdownRef = useRef(powerBreakdown);
  powerBreakdownRef.current = powerBreakdown;

  const [energyHistory, setEnergyHistory] = useState<EnergyHistoryPoint[]>(() => {
    const now = Date.now();
    const initial: EnergyHistoryPoint[] = [];
    for (let i = 11; i >= 0; i--) {
      const t = new Date(now - i * 4000);
      const label = t.toLocaleTimeString([], { minute: '2-digit', second: '2-digit' });
      const wave = Math.sin(i * 0.65) * 0.12;
      const hvacKw = Number((1.57 + (i % 4 === 0 ? 0.35 : 0) + wave * 0.5).toFixed(2));
      const poolKw = Number((2.98 + wave * 0.4).toFixed(2));
      const lightingKw = Number((0.68 + Math.cos(i * 0.5) * 0.06).toFixed(2));
      initial.push({
        time: label,
        hvacKw,
        poolKw,
        lightingKw,
        totalKw: Number((hvacKw + poolKw + lightingKw + 0.35).toFixed(2)),
      });
    }
    return initial;
  });

  // Sample real-time power usage every 2 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      const p = powerBreakdownRef.current;
      const time = new Date().toLocaleTimeString([], { minute: '2-digit', second: '2-digit' });
      setEnergyHistory((prev) => [
        ...prev.slice(-19),
        {
          time,
          hvacKw: p.hvacKw,
          poolKw: p.poolKw,
          lightingKw: p.lightingKw,
          totalKw: p.totalKw,
        },
      ]);
    }, 2000);
    return () => window.clearInterval(interval);
  }, []);

  // Also reflect immediate user control changes in the latest chart point
  useEffect(() => {
    setEnergyHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      if (
        last.hvacKw === powerBreakdown.hvacKw &&
        last.poolKw === powerBreakdown.poolKw &&
        last.lightingKw === powerBreakdown.lightingKw
      ) {
        return prev;
      }
      const next = [...prev];
      next[next.length - 1] = {
        ...last,
        hvacKw: powerBreakdown.hvacKw,
        poolKw: powerBreakdown.poolKw,
        lightingKw: powerBreakdown.lightingKw,
        totalKw: powerBreakdown.totalKw,
      };
      return next;
    });
  }, [powerBreakdown]);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0b0e14]">
      <SceneViewport
        cutawayMode={cutawayMode}
        timeOfDay={timeOfDay}
        showThermal={showThermal}
        showPins={showPins}
        cameraRequest={cameraRequest}
        zones={zones}
        lighting={lighting}
        pool={pool}
        devices={devices}
        pins={pins}
        onSelectRoom={handleSelectRoom}
        onPinClick={handlePinClick}
      />

      <SmartHomeHUD
        dockOpen={dockOpen}
        onToggleDock={() => setDockOpen((v) => !v)}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        cutawayMode={cutawayMode}
        onCutawayChange={setCutawayMode}
        timeOfDay={timeOfDay}
        onTimeOfDayChange={setTimeOfDay}
        showThermal={showThermal}
        onToggleThermal={() => setShowThermal((v) => !v)}
        showPins={showPins}
        onTogglePins={() => setShowPins((v) => !v)}
        activeCamera={activeCamera}
        onSelectCamera={handleSelectCamera}
        selectedRoomId={selectedRoomId}
        onSelectRoom={handleSelectRoom}
        zones={zones}
        onUpdateZoneTemp={handleUpdateZoneTemp}
        onUpdateZoneMode={handleUpdateZoneMode}
        lighting={lighting}
        onUpdateLighting={handleUpdateLighting}
        onApplyLightingPreset={handleApplyLightingPreset}
        pool={pool}
        onUpdatePool={handleUpdatePool}
        devices={devices}
        onUpdateDevices={handleUpdateDevices}
        powerBreakdown={powerBreakdown}
        energyHistory={energyHistory}
        voiceOpen={voiceOpen}
        voiceListening={voice.listening}
        onToggleVoice={() => setVoiceOpen((v) => !v)}
      />

      <WeatherCard
        weather={weather}
        loading={weatherLoading}
        usingGeolocation={usingGeolocation}
        onRefresh={refreshWeather}
        onRequestLocation={requestMyLocation}
      />

      <VoiceControlDrawer
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        supported={voice.supported}
        listening={voice.listening}
        transcript={voice.transcript}
        statusMessage={voice.statusMessage}
        lastMatched={voice.lastMatched}
        errorMessage={voice.errorMessage}
        voiceFeedbackEnabled={voice.voiceFeedbackEnabled}
        onToggleVoiceFeedback={() => voice.setVoiceFeedbackEnabled((v) => !v)}
        onToggleListening={voice.toggleListening}
        onRunCommand={voice.runCommand}
      />
    </main>
  );
}
