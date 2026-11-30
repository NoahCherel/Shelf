import type { WorldCity } from "../../core/settings";

export const WORLD_CITY_PRESETS: WorldCity[] = [
  { label: "New York", code: "NYC", timeZone: "America/New_York" },
  { label: "San Francisco", code: "SFO", timeZone: "America/Los_Angeles" },
  { label: "Chicago", code: "CHI", timeZone: "America/Chicago" },
  { label: "Toronto", code: "YYZ", timeZone: "America/Toronto" },
  { label: "São Paulo", code: "GRU", timeZone: "America/Sao_Paulo" },
  { label: "London", code: "LON", timeZone: "Europe/London" },
  { label: "Paris", code: "PAR", timeZone: "Europe/Paris" },
  { label: "Berlin", code: "BER", timeZone: "Europe/Berlin" },
  { label: "Madrid", code: "MAD", timeZone: "Europe/Madrid" },
  { label: "Zurich", code: "ZRH", timeZone: "Europe/Zurich" },
  { label: "Dubai", code: "DXB", timeZone: "Asia/Dubai" },
  { label: "Mumbai", code: "BOM", timeZone: "Asia/Kolkata" },
  { label: "Bangkok", code: "BKK", timeZone: "Asia/Bangkok" },
  { label: "Singapore", code: "SIN", timeZone: "Asia/Singapore" },
  { label: "Hong Kong", code: "HKG", timeZone: "Asia/Hong_Kong" },
  { label: "Shanghai", code: "SHA", timeZone: "Asia/Shanghai" },
  { label: "Seoul", code: "SEL", timeZone: "Asia/Seoul" },
  { label: "Tokyo", code: "TYO", timeZone: "Asia/Tokyo" },
  { label: "Sydney", code: "SYD", timeZone: "Australia/Sydney" },
  { label: "Auckland", code: "AKL", timeZone: "Pacific/Auckland" },
];

export interface ZonedTimeParts {
  hour: number;
  minute: number;
  second: number;
  time: string;
  suffix: string;
  isNight: boolean;
  shortOffset: string;
  offsetLabel: string;
  dayDelta: -1 | 0 | 1;
}

function numericPart(parts: Intl.DateTimeFormatPart[], type: Intl.DateTimeFormatPartTypes): number {
  const val = parts.find((p) => p.type === type)?.value ?? "0";
  return Number.parseInt(val, 10) || 0;
}

export function zonedParts(ms: number, timeZone: string, hour24: boolean): ZonedTimeParts {
  const d = new Date(ms);
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
    second: "numeric",
    hourCycle: "h23",
  });
  const parts = fmt.formatToParts(d);
  const year = numericPart(parts, "year");
  const month = numericPart(parts, "month");
  const day = numericPart(parts, "day");
  const hour = numericPart(parts, "hour") % 24;
  const minute = numericPart(parts, "minute");
  const second = numericPart(parts, "second");

  const pad = (n: number) => String(n).padStart(2, "0");
  const shown = hour24 ? pad(hour) : String(hour % 12 || 12);
  const suffix = hour24 ? "" : hour < 12 ? "AM" : "PM";
  const time = `${shown}:${pad(minute)}`;
  const isNight = hour < 6 || hour >= 18;

  // Compute signed hour difference relative to local system time.
  const localUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes());
  const targetUtc = Date.UTC(year, month - 1, day, hour, minute);
  const diffMin = Math.round((targetUtc - localUtc) / 60_000);
  const diffHours = Math.round((diffMin / 60) * 2) / 2;

  const localDayUtc = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const targetDayUtc = Date.UTC(year, month - 1, day);
  const dayDelta: -1 | 0 | 1 = targetDayUtc > localDayUtc ? 1 : targetDayUtc < localDayUtc ? -1 : 0;

  const dayWord = dayDelta === 1 ? "Tomorrow" : dayDelta === -1 ? "Yesterday" : "Today";
  const sign = diffHours > 0 ? "+" : diffHours < 0 ? "−" : "";
  const absH = Math.abs(diffHours);
  const shortOffset = diffHours === 0 ? "+0h" : `${sign}${absH}h`;
  const offsetLabel = diffHours === 0 ? `${dayWord}, Same` : `${dayWord}, ${sign}${absH}h`;

  return { hour, minute, second, time, suffix, isNight, shortOffset, offsetLabel, dayDelta };
}
