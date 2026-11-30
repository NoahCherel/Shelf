import type { Provider } from "../core/provider";
import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";

export interface AppStat {
  name: string;
  secs: number;
  category: "work" | "browser" | "communication" | "media" | "other" | string;
}

export interface SiteStat {
  name: string;
  secs: number;
}

export interface WeekDayPoint {
  date: string;
  totalSecs: number;
}

export interface ScreenTimeSnapshot {
  date: string;
  totalSecs: number;
  yesterdaySecs: number;
  hourlySecs: number[];
  longestFocusSecs: number;
  appSwitches: number;
  firstUseMin: number | null;
  topApps: AppStat[];
  topWebsites: SiteStat[];
  week: WeekDayPoint[];
  weekTotalSecs: number;
}

export function formatDuration(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  if (m > 0) return `${m}m`;
  return s > 0 ? "<1m" : "0m";
}

export function formatMinutesOfDay(min: number | null): string {
  if (min == null) return "—";
  const h = Math.floor(min / 60) % 24;
  const m = min % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export const SAMPLE_SCREENTIME: ScreenTimeSnapshot = {
  date: "2026-11-30",
  totalSecs: 16080, // 4h 28m
  yesterdaySecs: 14700, // 4h 5m
  hourlySecs: [
    0, 0, 0, 0, 0, 0, 0, 0,
    900, 2700, 3100, 2400, 1100, 1800, 2600, 1480,
    0, 0, 0, 0, 0, 0, 0, 0,
  ],
  longestFocusSecs: 3420, // 57m
  appSwitches: 42,
  firstUseMin: 8 * 60 + 42,
  topApps: [
    { name: "VS Code", secs: 7800, category: "work" },
    { name: "Chrome", secs: 4320, category: "browser" },
    { name: "Terminal", secs: 2100, category: "work" },
    { name: "Discord", secs: 1140, category: "communication" },
    { name: "Spotify", secs: 720, category: "media" },
  ],
  topWebsites: [
    { name: "GitHub", secs: 1920 },
    { name: "Localhost", secs: 1380 },
    { name: "Rust Docs", secs: 1020 },
  ],
  week: [
    { date: "2026-11-24", totalSecs: 18400 },
    { date: "2026-11-25", totalSecs: 15200 },
    { date: "2026-11-26", totalSecs: 21000 },
    { date: "2026-11-27", totalSecs: 13900 },
    { date: "2026-11-28", totalSecs: 9600 },
    { date: "2026-11-29", totalSecs: 14700 },
    { date: "2026-11-30", totalSecs: 16080 },
  ],
  weekTotalSecs: 108880,
};

export const screentimeProvider: Provider<ScreenTimeSnapshot> = {
  id: "screentime",
  intervalMs: 15_000,
  fetch: async () => {
    const trackWebsites = useSettings.getState().screenTime.trackWebsites;
    return invoke<ScreenTimeSnapshot>("screentime_snapshot", { trackWebsites });
  },
};
