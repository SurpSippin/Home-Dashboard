import {
  POOL_LIGHT_PRESETS,
  type CameraPresetId,
  type CutawayMode,
  type DevicesState,
  type DockTab,
  type HvacMode,
  type HvacZoneId,
  type LightingState,
  type PoolLightColorId,
  type PoolState,
  type TimeOfDay,
} from '../types/smartHome';

export interface VoiceActionHandlers {
  onUpdatePool: (patch: Partial<PoolState>) => void;
  onSetZoneTarget: (id: HvacZoneId, temp: number) => void;
  onSetZoneMode: (id: HvacZoneId, mode: HvacMode) => void;
  onUpdateLighting: (key: keyof LightingState, val: number) => void;
  onApplyLightingPreset: (preset: 'all-on' | 'evening' | 'all-off') => void;
  onUpdateDevices: (patch: Partial<DevicesState>) => void;
  onCutawayChange: (mode: CutawayMode) => void;
  onTimeOfDayChange: (tod: TimeOfDay) => void;
  onSelectCamera: (id: CameraPresetId) => void;
  onSelectRoom: (roomId: string) => void;
  onTabChange: (tab: DockTab) => void;
  onSetThermal: (show: boolean) => void;
  onSetPins: (show: boolean) => void;
  onSetDockOpen: (open: boolean) => void;
}

export interface VoiceParseResult {
  matched: boolean;
  summary: string;
}

function extractNumber(text: string): number | null {
  const match = text.match(/\b(\d{1,3})\b/);
  return match ? Number(match[1]) : null;
}

export function executeVoiceCommand(rawText: string, handlers: VoiceActionHandlers): VoiceParseResult {
  const text = rawText.toLowerCase().trim();
  if (!text) return { matched: false, summary: 'No command detected.' };

  const turnOn = /\b(turn on|switch on|enable|start|activate|open|light)\b/.test(text);
  const turnOff = /\b(turn off|switch off|disable|stop|shut off|close|kill)\b/.test(text);
  const num = extractNumber(text);

  // 1. Pool Light Colors & Power
  if (text.includes('pool light') || text.includes('pool led') || text.includes('underwater light')) {
    const matchedColor = POOL_LIGHT_PRESETS.find(
      (p) =>
        text.includes(p.id) ||
        text.includes(p.label.toLowerCase()) ||
        (p.id === 'cobalt' && text.includes('blue')) ||
        (p.id === 'emerald' && text.includes('green')) ||
        (p.id === 'violet' && (text.includes('purple') || text.includes('violet'))) ||
        (p.id === 'amber' && text.includes('orange')) ||
        (p.id === 'warm' && text.includes('white')) ||
        (p.id === 'aqua' && (text.includes('cyan') || text.includes('teal') || text.includes('aqua'))),
    );
    handlers.onTabChange('pool');
    handlers.onSetDockOpen(true);

    if (turnOff && !matchedColor && num === null) {
      handlers.onUpdatePool({ lightsOn: false });
      return { matched: true, summary: 'Pool LED lights turned off.' };
    }
    const patch: Partial<PoolState> = { lightsOn: true };
    if (matchedColor) patch.lightColor = matchedColor.id as PoolLightColorId;
    if (num !== null && num >= 5 && num <= 100) patch.lightBrightness = num;
    handlers.onUpdatePool(patch);
    return {
      matched: true,
      summary: `Pool lights set${matchedColor ? ` to ${matchedColor.label}` : ' on'}${patch.lightBrightness ? ` at ${patch.lightBrightness}%` : ''}.`,
    };
  }

  // 2. Pool Pump & Waterfalls
  if (text.includes('waterfall') || text.includes('scupper')) {
    handlers.onTabChange('pool');
    handlers.onSetDockOpen(true);
    if (turnOff) {
      handlers.onUpdatePool({ waterfallOn: false });
      return { matched: true, summary: 'Waterfall scuppers turned off.' };
    }
    handlers.onUpdatePool({ pumpOn: true, pumpRpm: 2750, waterfallOn: true });
    return { matched: true, summary: 'Waterfall scuppers and pool pump turned on.' };
  }

  if (text.includes('pool pump') || text.includes('pump')) {
    handlers.onTabChange('pool');
    handlers.onSetDockOpen(true);
    if (turnOff) {
      handlers.onUpdatePool({ pumpOn: false, pumpRpm: 0 });
      return { matched: true, summary: 'Pool pump turned off.' };
    }
    handlers.onUpdatePool({ pumpOn: true, pumpRpm: 2450 });
    return { matched: true, summary: 'Pool pump started at 2,450 RPM.' };
  }

  // 3. Pool Heater & Temperature
  if (text.includes('pool heater') || text.includes('spa heater') || (text.includes('pool') && (num !== null || text.includes('heat')))) {
    handlers.onTabChange('pool');
    handlers.onSetDockOpen(true);
    if (turnOff) {
      handlers.onUpdatePool({ heaterOn: false });
      return { matched: true, summary: 'Pool heater turned off.' };
    }
    if (num !== null) {
      const clamped = Math.min(104, Math.max(72, num));
      handlers.onUpdatePool({ heaterOn: true, pumpOn: true, pumpRpm: 2450, targetTemp: clamped });
      return { matched: true, summary: `Pool heater set to ${clamped}°F.` };
    }
    handlers.onUpdatePool({ heaterOn: true, pumpOn: true, pumpRpm: 2450 });
    return { matched: true, summary: 'Pool heater turned on.' };
  }

  // 4. Dolphin Pool Cleaner & Pavilion TV
  if (text.includes('cleaner') || text.includes('dolphin') || text.includes('robot')) {
    handlers.onTabChange('pool');
    const active = !turnOff;
    handlers.onUpdatePool({ cleanerActive: active });
    return { matched: true, summary: `Dolphin pool cleaner ${active ? 'started' : 'docked'}.` };
  }

  if (text.includes('tv') || text.includes('television')) {
    handlers.onTabChange('pool');
    const on = !turnOff;
    handlers.onUpdatePool({ pavilionTvOn: on });
    return { matched: true, summary: `Pavilion outdoor TV turned ${on ? 'on' : 'off'}.` };
  }

  // 5. Garage Door, Fireplace, Front Smart Lock
  if (text.includes('garage')) {
    handlers.onTabChange('rooms');
    const open = text.includes('open') || (turnOn && !text.includes('close'));
    handlers.onUpdateDevices({ garageDoorOpen: open });
    return { matched: true, summary: `2-Car Garage door ${open ? 'opening' : 'closing'}.` };
  }

  if (text.includes('fireplace') || text.includes('fire')) {
    handlers.onTabChange('rooms');
    const on = !turnOff;
    handlers.onUpdateDevices({ fireplaceOn: on });
    return { matched: true, summary: `Living room gas fireplace turned ${on ? 'on' : 'off'}.` };
  }

  if (text.includes('front door') || text.includes('lock')) {
    handlers.onTabChange('rooms');
    const locked = !text.includes('unlock');
    handlers.onUpdateDevices({ frontDoorLocked: locked });
    return { matched: true, summary: `Front entry door ${locked ? 'locked' : 'unlocked'}.` };
  }

  // 6. HVAC / Climate Zone Temperature & Modes
  if (
    text.includes('thermostat') ||
    text.includes('temperature') ||
    text.includes('climate') ||
    text.includes('ac') ||
    text.includes('hvac') ||
    text.includes('degrees') ||
    ((text.includes('living') || text.includes('master') || text.includes('east') || text.includes('study')) && num !== null && !text.includes('light'))
  ) {
    handlers.onTabChange('climate');
    handlers.onSetDockOpen(true);

    const zoneId: HvacZoneId = text.includes('master')
      ? 'master'
      : text.includes('east') || text.includes('study') || text.includes('bed')
        ? 'east'
        : 'living';

    if (text.includes('cool mode') || text.includes('cooling')) {
      handlers.onSetZoneMode(zoneId, 'cool');
      return { matched: true, summary: `Set ${zoneId} HVAC zone to Cool mode.` };
    }
    if (text.includes('heat mode') || text.includes('heating')) {
      handlers.onSetZoneMode(zoneId, 'heat');
      return { matched: true, summary: `Set ${zoneId} HVAC zone to Heat mode.` };
    }
    if (text.includes('auto mode')) {
      handlers.onSetZoneMode(zoneId, 'auto');
      return { matched: true, summary: `Set ${zoneId} HVAC zone to Auto mode.` };
    }
    if (num !== null && num >= 60 && num <= 85) {
      handlers.onSetZoneTarget(zoneId, num);
      return { matched: true, summary: `Set ${zoneId} zone target to ${num}°F.` };
    }
  }

  // 7. Home & Exterior Lighting Presets and Room Dimmers
  if (text.includes('light') || text.includes('lamp') || text.includes('dim') || text.includes('bright')) {
    handlers.onTabChange('lighting');
    handlers.onSetDockOpen(true);

    if (text.includes('all lights off') || (text.includes('all') && turnOff)) {
      handlers.onApplyLightingPreset('all-off');
      return { matched: true, summary: 'All home and exterior lights turned off.' };
    }
    if (text.includes('all lights on') || (text.includes('all') && turnOn)) {
      handlers.onApplyLightingPreset('all-on');
      return { matched: true, summary: 'All home and exterior lights set to 100%.' };
    }
    if (text.includes('evening')) {
      handlers.onApplyLightingPreset('evening');
      return { matched: true, summary: 'Evening Warmth lighting scene applied.' };
    }

    const level = turnOff ? 0 : num !== null ? Math.min(100, Math.max(0, num)) : turnOn ? 100 : 75;
    if (text.includes('kitchen') || text.includes('breakfast')) {
      handlers.onUpdateLighting('kitchen', level);
      return { matched: true, summary: `Kitchen lighting set to ${level}%.` };
    }
    if (text.includes('master')) {
      handlers.onUpdateLighting('master', level);
      return { matched: true, summary: `Master suite lighting set to ${level}%.` };
    }
    if (text.includes('east') || text.includes('study') || text.includes('dining') || text.includes('bedroom')) {
      handlers.onUpdateLighting('eastWing', level);
      return { matched: true, summary: `East wing lighting set to ${level}%.` };
    }
    if (text.includes('exterior') || text.includes('porch')) {
      handlers.onUpdateLighting('exterior', level);
      return { matched: true, summary: `Exterior porch lighting set to ${level}%.` };
    }
    if (text.includes('pavilion') || text.includes('cabana')) {
      handlers.onUpdateLighting('pavilion', level);
      return { matched: true, summary: `Pool pavilion lighting set to ${level}%.` };
    }
    if (text.includes('living') || text.includes('entry')) {
      handlers.onUpdateLighting('living', level);
      return { matched: true, summary: `Living room lighting set to ${level}%.` };
    }
  }

  // 8. Time of Day / Cutaway Views / Thermal / Pins
  if (text.includes('night')) {
    handlers.onTimeOfDayChange('night');
    return { matched: true, summary: 'Switched scene to Night atmosphere.' };
  }
  if (text.includes('twilight') || text.includes('dusk')) {
    handlers.onTimeOfDayChange('twilight');
    return { matched: true, summary: 'Switched scene to Twilight atmosphere.' };
  }
  if (text.includes('sunset')) {
    handlers.onTimeOfDayChange('sunset');
    return { matched: true, summary: 'Switched scene to Sunset atmosphere.' };
  }
  if (text.includes('daylight') || text.includes('daytime')) {
    handlers.onTimeOfDayChange('day');
    return { matched: true, summary: 'Switched scene to Daylight atmosphere.' };
  }

  if (text.includes('cutaway')) {
    handlers.onCutawayChange('cutaway');
    return { matched: true, summary: 'Switched to architectural Cutaway view.' };
  }
  if (text.includes('lift') && text.includes('roof')) {
    handlers.onCutawayChange('lifted');
    return { matched: true, summary: 'Roof lifted for floorplan inspection.' };
  }
  if (text.includes('exterior')) {
    handlers.onCutawayChange('exterior');
    return { matched: true, summary: 'Switched to full Exterior roof view.' };
  }

  if (text.includes('thermal')) {
    const show = !turnOff && !text.includes('hide');
    handlers.onSetThermal(show);
    return { matched: true, summary: `Thermal heatmap ${show ? 'enabled' : 'hidden'}.` };
  }
  if (text.includes('pins') || text.includes('indicators')) {
    const show = !turnOff && !text.includes('hide');
    handlers.onSetPins(show);
    return { matched: true, summary: `3D status pins ${show ? 'shown' : 'hidden'}.` };
  }

  // 9. Navigation & Tabs
  if (text.includes('energy') || text.includes('power') || text.includes('usage')) {
    handlers.onTabChange('energy');
    handlers.onSetDockOpen(true);
    return { matched: true, summary: 'Opened Energy analytics tab.' };
  }
  if (text.includes('hide controls') || text.includes('zen')) {
    handlers.onSetDockOpen(false);
    return { matched: true, summary: 'Controls hidden.' };
  }
  if (text.includes('show controls')) {
    handlers.onSetDockOpen(true);
    return { matched: true, summary: 'Controls expanded.' };
  }

  // Camera & Room Fly-To
  if (text.includes('overview') || text.includes('home view')) {
    handlers.onSelectCamera('overview');
    return { matched: true, summary: 'Camera moved to Residence Overview.' };
  }
  if (text.includes('front')) {
    handlers.onSelectCamera('front');
    return { matched: true, summary: 'Camera moved to Front Facade.' };
  }
  if (text.includes('top') || text.includes('plan')) {
    handlers.onSelectCamera('top');
    return { matched: true, summary: 'Camera moved to Top Floorplan view.' };
  }
  if (text.includes('pool') || text.includes('backyard') || text.includes('pavilion')) {
    handlers.onSelectCamera('pool');
    handlers.onTabChange('pool');
    return { matched: true, summary: 'Camera moved to Pool & Pavilion.' };
  }
  if (text.includes('master')) {
    handlers.onSelectRoom('master');
    return { matched: true, summary: 'Camera focused on Master Suite.' };
  }
  if (text.includes('kitchen')) {
    handlers.onSelectRoom('kitchen');
    return { matched: true, summary: 'Camera focused on Kitchen & Breakfast.' };
  }
  if (text.includes('living')) {
    handlers.onSelectRoom('living');
    return { matched: true, summary: 'Camera focused on Living Room.' };
  }
  if (text.includes('study')) {
    handlers.onSelectRoom('study');
    return { matched: true, summary: 'Camera focused on Study & Entry.' };
  }

  return {
    matched: false,
    summary: `Unrecognized command: "${rawText}". Try "Turn on waterfall", "Set pool heater to 88", or "Open garage door".`,
  };
}
