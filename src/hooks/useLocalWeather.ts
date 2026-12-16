import { useCallback, useEffect, useState } from 'react';
import type { WeatherConditionKind, WeatherData, WeatherForecastDay } from '../types/smartHome';

// Default Starrett Residence coordinates (Southern Piney Woods / Montgomery County, TX)
const DEFAULT_COORDS = {
  lat: 30.1658,
  lon: -95.4613,
  label: 'Starrett Residence · Montgomery, TX',
};

function mapWmoCode(code: number): { label: string; kind: WeatherConditionKind } {
  if (code === 0) return { label: 'Clear Sky', kind: 'clear' };
  if (code === 1 || code === 2) return { label: 'Partly Cloudy', kind: 'partly-cloudy' };
  if (code === 3 || code === 45 || code === 48) return { label: 'Overcast', kind: 'cloudy' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return { label: 'Rain Showers', kind: 'rain' };
  if (code >= 95) return { label: 'Thunderstorms', kind: 'storm' };
  return { label: 'Partly Cloudy', kind: 'partly-cloudy' };
}

function buildFallbackWeather(locationLabel: string): WeatherData {
  const now = new Date();
  const hour = now.getHours();
  const isDay = hour >= 7 && hour <= 18;
  const diurnalOffset = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 7;
  const temperatureF = Number((64 + diurnalOffset).toFixed(1));
  const uvIndex = isDay ? Number((Math.max(0.5, Math.sin(((hour - 7) / 11) * Math.PI) * 5.2)).toFixed(1)) : 0;

  const days = ['Today', 'Tomorrow', 'Next'];
  const forecast: WeatherForecastDay[] = [0, 1, 2].map((offset) => {
    const d = new Date(now.getTime() + offset * 86400000);
    const label = offset === 0 ? days[0] : d.toLocaleDateString([], { weekday: 'short' });
    return {
      label,
      highTemp: Math.round(71 + offset * 2),
      lowTemp: Math.round(52 + offset),
      condition: offset === 2 ? 'cloudy' : offset === 1 ? 'clear' : 'partly-cloudy',
    };
  });

  return {
    locationLabel,
    temperatureF,
    feelsLikeF: Number((temperatureF + 0.8).toFixed(1)),
    humidity: 58,
    windMph: 6.4,
    uvIndex,
    conditionLabel: isDay ? 'Partly Cloudy' : 'Clear Evening',
    conditionKind: isDay ? 'partly-cloudy' : 'clear',
    isLiveApi: false,
    updatedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    forecast,
  };
}

export function useLocalWeather() {
  const [coords, setCoords] = useState(DEFAULT_COORDS);
  const [weather, setWeather] = useState<WeatherData>(() => buildFallbackWeather(DEFAULT_COORDS.label));
  const [loading, setLoading] = useState<boolean>(true);
  const [usingGeolocation, setUsingGeolocation] = useState<boolean>(false);

  const fetchWeather = useCallback(async (lat: number, lon: number, label: string, signal?: AbortSignal) => {
    setLoading(true);
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&hourly=uv_index` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
        `&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=auto&forecast_days=3`;

      const res = await fetch(url, { signal });
      if (!res.ok) throw new Error(`Weather HTTP ${res.status}`);
      const json = await res.json();

      const cur = json.current;
      const currentHourIdx = (() => {
        if (!Array.isArray(json.hourly?.time) || !cur?.time) return 0;
        const curPrefix = String(cur.time).slice(0, 13);
        const idx = json.hourly.time.findIndex((t: string) => t.startsWith(curPrefix));
        return idx >= 0 ? idx : 0;
      })();

      const uvRaw = Number(json.hourly?.uv_index?.[currentHourIdx] ?? 0);
      const wmo = mapWmoCode(Number(cur.weather_code ?? 1));

      const forecast: WeatherForecastDay[] = (json.daily?.time ?? []).slice(0, 3).map((iso: string, i: number) => {
        const d = new Date(`${iso}T12:00:00`);
        const dayLabel = i === 0 ? 'Today' : d.toLocaleDateString([], { weekday: 'short' });
        const dayWmo = mapWmoCode(Number(json.daily.weather_code?.[i] ?? 1));
        return {
          label: dayLabel,
          highTemp: Math.round(Number(json.daily.temperature_2m_max?.[i] ?? 72)),
          lowTemp: Math.round(Number(json.daily.temperature_2m_min?.[i] ?? 54)),
          condition: dayWmo.kind,
        };
      });

      setWeather({
        locationLabel: label,
        temperatureF: Number(Number(cur.temperature_2m).toFixed(1)),
        feelsLikeF: Number(Number(cur.apparent_temperature ?? cur.temperature_2m).toFixed(1)),
        humidity: Math.round(Number(cur.relative_humidity_2m)),
        windMph: Number(Number(cur.wind_speed_10m).toFixed(1)),
        uvIndex: Number(uvRaw.toFixed(1)),
        conditionLabel: wmo.label,
        conditionKind: wmo.kind,
        isLiveApi: true,
        updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        forecast: forecast.length > 0 ? forecast : buildFallbackWeather(label).forecast,
      });
    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      setWeather(buildFallbackWeather(label));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    fetchWeather(coords.lat, coords.lon, coords.label, controller.signal);

    // Refresh live weather every 5 minutes
    const timer = window.setInterval(() => {
      fetchWeather(coords.lat, coords.lon, coords.label);
    }, 300000);

    return () => {
      controller.abort();
      window.clearInterval(timer);
    };
  }, [coords, fetchWeather]);

  const requestMyLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUsingGeolocation(true);
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
          label: 'Starrett Residence · Local GPS',
        });
      },
      () => {
        setLoading(false);
      },
      { timeout: 6000 },
    );
  }, []);

  const refresh = useCallback(() => {
    fetchWeather(coords.lat, coords.lon, coords.label);
  }, [coords, fetchWeather]);

  return { weather, loading, usingGeolocation, requestMyLocation, refresh };
}
