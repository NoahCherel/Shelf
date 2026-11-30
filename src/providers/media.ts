import { refresh } from "../core/provider";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";

export interface MediaInfo {
  title: string;
  artist: string;
  album: string;
  playing: boolean;
  position_ms: number;
  duration_ms: number;
  cover: string | null;
  app_id: string;
}

export type MediaAction = "toggle" | "play" | "pause" | "next" | "prev";

export const SAMPLE_MEDIA: MediaInfo = {
  title: "Midnight City",
  artist: "M83",
  album: "Hurry Up, We're Dreaming",
  playing: true,
  position_ms: 94_000,
  duration_ms: 243_000,
  cover: null,
  app_id: "Spotify",
};

export const mediaProvider: Provider<MediaInfo | null> = {
  id: "media",
  intervalMs: 1500,
  cache: false,
  fetch: () => invoke<MediaInfo | null>("media_info"),
};

export async function sendMediaCommand(action: MediaAction): Promise<void> {
  await invoke("media_command", { action }).catch(() => {});
  refresh(mediaProvider);
}

export function mediaProgress(info: MediaInfo | null): number {
  if (!info || info.duration_ms <= 0) return 0;
  return Math.min(1, Math.max(0, info.position_ms / info.duration_ms));
}

export function formatMediaTime(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${min}:${String(sec).padStart(2, "0")}`;
}
