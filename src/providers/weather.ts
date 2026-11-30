import { runNow } from "../core/provider";
import { useSettings } from "../core/settings";
import { useProvider } from "../core/useProvider";
import type { Provider, ProviderError } from "../core/widget";
import { ensureOk, httpGet } from "./http";

interface WeatherDay {
  date: string;
  code: number;
  max: number;
  min: number;
  sunrise?: string;
  sunset?: string;
  precipProbMax?: number;
  uvMax?: number;
}

export interface WeatherHour {
  time: string;
  label: string;
  temp: number;
  code: number;
  precipProb: number;
}

export interface Weather {
  city: string;
  temp: number;
  code: number;
  condition?: string;
  feelsLike?: number;
  humidity?: number;
  windKmh?: number;
  rainMm?: number;
  isDay?: boolean;
  sunrise?: string;
  sunset?: string;
  uvMax?: number;
  hourly?: WeatherHour[];
  days: WeatherDay[];
}

export type WeatherKind = "sun" | "cloud" | "rain" | "snow" | "storm";

/** WMO weather codes, as Open-Meteo reports them. */
export function weatherKind(code: number): WeatherKind {
  if (code <= 1) return "sun";
  if (code >= 95 && code <= 99) return "storm";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  return "cloud";
}

export function weatherCondition(code: number): string {
  if (code === 0) return "Clear";
  if (code === 1) return "Mainly Clear";
  if (code === 2) return "Partly Cloudy";
  if (code === 3) return "Overcast";
  if (code === 45 || code === 48) return "Fog";
  if (code >= 51 && code <= 57) return "Drizzle";
  if (code >= 61 && code <= 67) return "Rain";
  if (code >= 71 && code <= 77) return "Snow";
  if (code >= 80 && code <= 82) return "Showers";
  if (code === 85 || code === 86) return "Snow";
  if (code >= 95 && code <= 99) return "Thunderstorm";
  return "Cloudy";
}

function clockMinutes(hhmm: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}

/** Clamped [0, 1] fraction of daylight elapsed between sunrise and sunset. */
export function sunProgress(sunrise: string, sunset: string, now = new Date()): number {
  const rise = clockMinutes(sunrise);
  const set = clockMinutes(sunset);
  if (rise === null || set === null || set <= rise) return 0.5;
  const cur = now.getHours() * 60 + now.getMinutes();
  return Math.min(1, Math.max(0, (cur - rise) / (set - rise)));
}

function hhmmOf(iso: string | undefined): string | undefined {
  if (!iso) return undefined;
  const part = iso.split("T")[1];
  return part ? part.slice(0, 5) : undefined;
}

interface ForecastBody {
  current: {
    temperature_2m: number;
    weather_code: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    wind_speed_10m?: number;
    precipitation?: number;
    is_day?: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation_probability?: number[];
  };
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    sunrise?: string[];
    sunset?: string[];
    precipitation_probability_max?: number[];
    uv_index_max?: number[];
  };
}

export function parseWeather(body: ForecastBody, city: string, now = new Date()): Weather {
  const { daily, current, hourly } = body;
  const days: WeatherDay[] = daily.time.map((date, i) => ({
    date,
    code: daily.weather_code[i],
    max: Math.round(daily.temperature_2m_max[i]),
    min: Math.round(daily.temperature_2m_min[i]),
    sunrise: hhmmOf(daily.sunrise?.[i]),
    sunset: hhmmOf(daily.sunset?.[i]),
    precipProbMax: daily.precipitation_probability_max?.[i],
    uvMax: daily.uv_index_max?.[i],
  }));

  let nextHours: WeatherHour[] | undefined;
  if (hourly?.time?.length) {
    const pad = (n: number) => String(n).padStart(2, "0");
    const nowKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}T${pad(now.getHours())}:00`;
    let startIdx = hourly.time.findIndex((t) => t >= nowKey);
    if (startIdx < 0) startIdx = 0;
    nextHours = hourly.time.slice(startIdx, startIdx + 12).map((time, idx) => ({
      time,
      label: idx === 0 ? "Now" : (hhmmOf(time) ?? time),
      temp: Math.round(hourly.temperature_2m[startIdx + idx] ?? current.temperature_2m),
      code: hourly.weather_code[startIdx + idx] ?? current.weather_code,
      precipProb: Math.round(hourly.precipitation_probability?.[startIdx + idx] ?? 0),
    }));
  }

  return {
    city,
    temp: Math.round(current.temperature_2m),
    code: current.weather_code,
    condition: weatherCondition(current.weather_code),
    feelsLike: current.apparent_temperature !== undefined ? Math.round(current.apparent_temperature) : undefined,
    humidity: current.relative_humidity_2m !== undefined ? Math.round(current.relative_humidity_2m) : undefined,
    windKmh: current.wind_speed_10m !== undefined ? Math.round(current.wind_speed_10m) : undefined,
    rainMm: current.precipitation !== undefined ? Math.round(current.precipitation * 10) / 10 : undefined,
    isDay: current.is_day !== undefined ? current.is_day === 1 : undefined,
    sunrise: days[0]?.sunrise,
    sunset: days[0]?.sunset,
    uvMax: days[0]?.uvMax !== undefined ? Math.round(days[0].uvMax) : undefined,
    hourly: nextHours,
    days,
  };
}

export const SAMPLE_WEATHER: Weather = {
  city: "Dubai",
  temp: 36,
  code: 0,
  condition: "Clear",
  feelsLike: 38,
  humidity: 34,
  windKmh: 14,
  rainMm: 0,
  isDay: true,
  sunrise: "06:14",
  sunset: "18:05",
  uvMax: 8,
  hourly: [
    { time: "2026-10-18T14:00", label: "Now", temp: 36, code: 0, precipProb: 0 },
    { time: "2026-10-18T15:00", label: "15:00", temp: 37, code: 0, precipProb: 0 },
    { time: "2026-10-18T16:00", label: "16:00", temp: 35, code: 1, precipProb: 0 },
    { time: "2026-10-18T17:00", label: "17:00", temp: 33, code: 2, precipProb: 5 },
    { time: "2026-10-18T18:00", label: "18:00", temp: 31, code: 2, precipProb: 5 },
    { time: "2026-10-18T19:00", label: "19:00", temp: 29, code: 1, precipProb: 0 },
  ],
  days: [
    { date: "2026-10-18", code: 0, max: 41, min: 29, sunrise: "06:14", sunset: "18:05", precipProbMax: 0, uvMax: 8 },
    { date: "2026-10-19", code: 1, max: 39, min: 28, sunrise: "06:15", sunset: "18:04", precipProbMax: 5, uvMax: 8 },
    { date: "2026-10-20", code: 2, max: 37, min: 27, sunrise: "06:15", sunset: "18:03", precipProbMax: 10, uvMax: 7 },
    { date: "2026-10-21", code: 0, max: 38, min: 27, sunrise: "06:16", sunset: "18:02", precipProbMax: 0, uvMax: 8 },
    { date: "2026-10-22", code: 3, max: 35, min: 26, sunrise: "06:16", sunset: "18:01", precipProbMax: 15, uvMax: 6 },
  ],
};

const currentCity = () => useSettings.getState().weather.city.trim();

export const weatherProvider: Provider<Weather> = {
  id: "weather",
  intervalMs: 30 * 60_000,
  needsSetup: async () => !currentCity(),
  fetch: async () => {
    const city = currentCity();
    const geo = await httpGet({
      url: `https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`,
    });
    ensureOk(geo, {});
    const place = (JSON.parse(geo.body) as { results?: { latitude: number; longitude: number }[] }).results?.[0];
    if (!place) throw { kind: "notfound", message: `Couldn't find a city called "${city}".` } satisfies ProviderError;
    const forecast = await httpGet({
      url:
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
        "&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,precipitation,is_day" +
        "&hourly=temperature_2m,weather_code,precipitation_probability" +
        "&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_probability_max,uv_index_max" +
        "&timezone=auto&forecast_days=7",
    });
    ensureOk(forecast, {});
    return parseWeather(JSON.parse(forecast.body), city);
  },
};

// A new city, here or in another window, needs new weather straight away.
useSettings.subscribe((now, before) => {
  if (now.weather.city !== before.weather.city) runNow(weatherProvider);
});

/** For tiles that show weather next to the time. Null means none to show. */
export function useWeather(preview: boolean | undefined, sample: Weather): Weather | null {
  const city = useSettings((s) => s.weather.city.trim());
  const { data } = useProvider(preview ? undefined : weatherProvider, preview ? sample : undefined);
  if (preview) return sample;
  return data && data.city === city ? data : null;
}
