export type CutawayMode = 'cutaway' | 'lifted' | 'exterior';
export type TimeOfDay = 'day' | 'sunset' | 'twilight' | 'night';
export type CameraPresetId = 'overview' | 'front' | 'living' | 'master' | 'pool' | 'top';
export type DockTab = 'pool' | 'climate' | 'lighting' | 'rooms' | 'energy';

export interface PowerBreakdown {
  hvacKw: number;
  poolKw: number;
  lightingKw: number;
  standbyKw: number;
  totalKw: number;
}

export interface EnergyHistoryPoint {
  time: string;
  hvacKw: number;
  poolKw: number;
  lightingKw: number;
  totalKw: number;
}

export type WeatherConditionKind = 'clear' | 'partly-cloudy' | 'cloudy' | 'rain' | 'storm';

export interface WeatherForecastDay {
  label: string;
  highTemp: number;
  lowTemp: number;
  condition: WeatherConditionKind;
}

export interface WeatherData {
  locationLabel: string;
  temperatureF: number;
  feelsLikeF: number;
  humidity: number;
  windMph: number;
  uvIndex: number;
  conditionLabel: string;
  conditionKind: WeatherConditionKind;
  isLiveApi: boolean;
  updatedAt: string;
  forecast: WeatherForecastDay[];
}

export type HvacZoneId = 'living' | 'master' | 'east';
export type HvacMode = 'cool' | 'heat' | 'auto' | 'off';

export interface HvacZoneState {
  id: HvacZoneId;
  name: string;
  roomsLabel: string;
  currentTemp: number;
  targetTemp: number;
  humidity: number;
  mode: HvacMode;
  activeState: 'cooling' | 'heating' | 'idle';
}

export interface LightingState {
  living: number;     // 0 - 100
  kitchen: number;    // 0 - 100
  master: number;     // 0 - 100
  eastWing: number;   // 0 - 100 (Study, Dining, Bed 2, Bed 3)
  exterior: number;   // 0 - 100 (Front porch, back porch, driveway)
  pavilion: number;   // 0 - 100 (Pool pavilion truss & sconces)
}

export type PoolLightColorId = 'aqua' | 'cobalt' | 'emerald' | 'warm' | 'amber' | 'violet';

export interface PoolLightPreset {
  id: PoolLightColorId;
  label: string;
  hex: string;
  waterTint: string;
}

export const POOL_LIGHT_PRESETS: PoolLightPreset[] = [
  { id: 'aqua', label: 'Caribbean Aqua', hex: '#06d6d0', waterTint: '#118ea3' },
  { id: 'cobalt', label: 'Deep Cobalt', hex: '#2563eb', waterTint: '#1d4ed8' },
  { id: 'emerald', label: 'Lagoon Emerald', hex: '#10b981', waterTint: '#0d7a5f' },
  { id: 'warm', label: 'Warm White', hex: '#fde68a', waterTint: '#1c7c8c' },
  { id: 'amber', label: 'Sunset Amber', hex: '#f97316', waterTint: '#8a4b2a' },
  { id: 'violet', label: 'Twilight Violet', hex: '#8b5cf6', waterTint: '#4f3b96' },
];

export interface PoolState {
  pumpOn: boolean;
  pumpRpm: number;          // e.g. 2450 RPM when on, 0 when off
  waterfallOn: boolean;     // 3 sheer descent scuppers on raised stone wall
  heaterOn: boolean;
  currentTemp: number;      // e.g. 82.4 °F
  targetTemp: number;       // 72 - 104 °F
  lightsOn: boolean;
  lightColor: PoolLightColorId;
  lightBrightness: number;  // 0 - 100
  cleanerActive: boolean;   // Dolphin robotic cleaner
  pavilionTvOn: boolean;    // Outdoor TV under pavilion
}

export interface DevicesState {
  garageDoorOpen: boolean;
  fireplaceOn: boolean;
  frontDoorLocked: boolean;
}

export interface RoomDefinition {
  id: string;
  name: string;
  dimensions: string;
  ceiling: string;
  zone: HvacZoneId | 'garage' | 'outdoor';
  // World coordinates (Three.js scene units, 1 ft = 0.25 units)
  center: [number, number, number];
  cameraOffset: [number, number, number];
}

export const BLUEPRINT_ROOMS: RoomDefinition[] = [
  {
    id: 'living',
    name: 'Living Room',
    dimensions: "19'-6\" × 20'-0\"",
    ceiling: "9' Clg · Gas Fireplace",
    zone: 'living',
    center: [-1.8, 1.0, 0.2],
    cameraOffset: [-1.8, 10.5, 9.5],
  },
  {
    id: 'kitchen',
    name: 'Kitchen & Breakfast',
    dimensions: "17'-6\" × 18'-0\"",
    ceiling: "9' Clg · Tile · Eating Bar",
    zone: 'living',
    center: [2.2, 1.0, -0.5],
    cameraOffset: [4.5, 10.2, 8.2],
  },
  {
    id: 'master',
    name: 'Master Suite & Bath',
    dimensions: "18'-4\" × 46'-8\"",
    ceiling: "9' Clg · 6' Garden Tub",
    zone: 'master',
    center: [-7.8, 1.0, -0.8],
    cameraOffset: [-14.0, 10.5, 7.5],
  },
  {
    id: 'study',
    name: 'Study & Entry',
    dimensions: "11'-8\" × 11'-4\"",
    ceiling: "9' Clg · Arched Gable",
    zone: 'east',
    center: [-4.6, 1.0, 4.4],
    cameraOffset: [-6.0, 9.0, 13.0],
  },
  {
    id: 'dining',
    name: 'Formal Dining',
    dimensions: "14'-0\" × 12'-0\"",
    ceiling: "9' Clg · Wet Bar",
    zone: 'east',
    center: [1.5, 1.0, 4.0],
    cameraOffset: [2.5, 9.0, 12.5],
  },
  {
    id: 'east_beds',
    name: 'Bedrooms 2 & 3',
    dimensions: "12'-4\" & 14'-0\"",
    ceiling: "9' Clg · Shared Bath",
    zone: 'east',
    center: [6.4, 1.0, 4.2],
    cameraOffset: [11.0, 10.0, 13.0],
  },
  {
    id: 'garage',
    name: 'Utility & 2-Car Garage',
    dimensions: "23'-4\" × 22'-0\"",
    ceiling: "9' Clg · 16'×7' Ovrhd Dr",
    zone: 'garage',
    center: [7.6, 1.0, -2.5],
    cameraOffset: [17.0, 10.0, -4.5],
  },
  {
    id: 'pool',
    name: 'Pool & Waterfall Wall',
    dimensions: "34'-0\" × 16'-0\"",
    ceiling: "Travertine Deck · 3 Scuppers",
    zone: 'outdoor',
    center: [-1.0, 0.2, -11.5],
    cameraOffset: [5.5, 8.5, -20.0],
  },
  {
    id: 'pavilion',
    name: 'Pool Pavilion & Kitchen',
    dimensions: "18'-0\" × 15'-0\"",
    ceiling: "Timber King-Post · Outdoor TV",
    zone: 'outdoor',
    center: [-8.2, 1.0, -11.4],
    cameraOffset: [-1.5, 6.8, -16.5],
  },
];

export interface DevicePinProjection {
  id: string;
  label: string;
  detail: string;
  active: boolean;
  accentHex: string;
  x: number;
  y: number;
  visible: boolean;
  kind: 'pool-pump' | 'pool-heater' | 'pool-lights' | 'fireplace' | 'garage' | 'pavilion-tv' | 'front-lock' | 'thermostat';
}

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'overview',
    label: 'Overview',
    position: [16.5, 16.5, 16.5],
    target: [-0.8, 0.4, -3.5],
  },
  {
    id: 'front',
    label: 'Front Facade',
    position: [-2.0, 6.5, 22.0],
    target: [0.0, 1.4, 2.0],
  },
  {
    id: 'living',
    label: 'Living & Kitchen',
    position: [0.5, 12.5, 10.5],
    target: [0.2, 0.6, -0.5],
  },
  {
    id: 'master',
    label: 'Master Suite',
    position: [-15.5, 11.5, 6.5],
    target: [-7.5, 0.6, -0.5],
  },
  {
    id: 'pool',
    label: 'Pool & Pavilion',
    position: [7.8, 7.2, -19.5],
    target: [-3.2, 0.6, -11.5],
  },
  {
    id: 'top',
    label: 'Top Plan',
    position: [-0.5, 28.0, -3.4],
    target: [-0.5, 0.0, -3.5],
  },
];
