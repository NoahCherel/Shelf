import { refresh } from "../core/provider";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { systemProvider, type SystemData } from "./system";

export interface KeyboardLayout {
  hkl: string;
  code: string;
  name: string;
  active: boolean;
}

export const languageProvider: Provider<KeyboardLayout[]> = {
  id: "language",
  intervalMs: 1500,
  cache: false,
  fetch: () => invoke<KeyboardLayout[]>("language_state"),
};

export async function switchLanguage(hkl?: string): Promise<void> {
  await invoke("language_switch", { hkl: hkl ?? null }).catch(() => {});
  refresh(languageProvider);
}

export interface SensorReading {
  name: string;
  temp_c: number;
  max_c: number | null;
}

export interface TemperatureData {
  primary_c: number | null;
  primary_name: string;
  sensors: SensorReading[];
  history: number[];
  cpu: number;
  memory: number;
}

export function formatTemp(c: number, unit: "C" | "F"): string {
  const val = unit === "F" ? (c * 9) / 5 + 32 : c;
  return `${Math.round(val)}°`;
}

export const temperatureProvider: Provider<TemperatureData> = {
  id: "temperature",
  intervalMs: 2500,
  cache: false,
  fetch: async (prev) => {
    const [raw, sys] = await Promise.all([
      invoke<{ primary_c: number | null; primary_name: string; sensors: SensorReading[] }>("temperature_stats"),
      systemProvider.fetch(null as unknown as SystemData).catch(() => ({ cpu: 0, memory: 0, battery: null })),
    ]);
    const hist = [...(prev?.history ?? [])];
    if (raw.primary_c !== null) {
      hist.push(raw.primary_c);
      if (hist.length > 240) hist.shift();
    }
    return {
      ...raw,
      history: hist,
      cpu: sys.cpu,
      memory: sys.memory,
    };
  },
};

export interface NetworkData {
  down_bps: number;
  up_bps: number;
  interface: string;
  downHistory: number[];
  upHistory: number[];
}

export function formatBytesPerSec(bps: number): string {
  if (bps < 1024) return `${bps} B/s`;
  const kb = bps / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB/s`;
  const mb = kb / 1024;
  return `${mb < 10 ? mb.toFixed(1) : Math.round(mb)} MB/s`;
}

export const networkProvider: Provider<NetworkData> = {
  id: "network",
  intervalMs: 1500,
  cache: false,
  fetch: async (prev) => {
    const raw = await invoke<{ down_bps: number; up_bps: number; interface: string }>("network_stats");
    const downHistory = [...(prev?.downHistory ?? []), raw.down_bps].slice(-30);
    const upHistory = [...(prev?.upHistory ?? []), raw.up_bps].slice(-30);
    return { ...raw, downHistory, upHistory };
  },
};

export interface MicState {
  available: boolean;
  muted: boolean;
  device: string | null;
}

export const micProvider: Provider<MicState> = {
  id: "microphone",
  intervalMs: 2000,
  cache: false,
  fetch: () => invoke<MicState>("mic_state"),
};

export async function toggleMicMute(muted: boolean): Promise<void> {
  await invoke("mic_set_mute", { muted }).catch(() => {});
  refresh(micProvider);
}
