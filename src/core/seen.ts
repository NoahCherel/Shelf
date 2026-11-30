import { create } from "zustand";
import { STORE } from "./names";
import { invoke, listen } from "./tauri";

interface SeenData {
  widgets: string[];
  settings: string[];
}

interface SeenState extends SeenData {
  loaded: boolean;
  load(): Promise<void>;
  markWidget(id: string): void;
  markSetting(key: string): void;
  markSettings(keys: string[]): void;
}

const stringArray = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];

export function sanitizeSeen(raw: unknown): SeenData {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) return { widgets: [], settings: [] };
  const obj = raw as Record<string, unknown>;
  return {
    widgets: stringArray(obj.widgets),
    settings: stringArray(obj.settings),
  };
}

function save(data: SeenData) {
  invoke("store_save", { name: STORE.seen, value: data }).catch(() => {});
}

export const useSeen = create<SeenState>((set, get) => ({
  widgets: [],
  settings: [],
  loaded: false,
  async load() {
    const saved = await invoke("store_load", { name: STORE.seen }).catch(() => null);
    set({ ...sanitizeSeen(saved), loaded: true });
  },
  markWidget(id) {
    const cur = get();
    if (cur.widgets.includes(id)) return;
    const next = { widgets: [...cur.widgets, id], settings: cur.settings };
    set(next);
    save(next);
  },
  markSetting(key) {
    const cur = get();
    if (cur.settings.includes(key)) return;
    const next = { widgets: cur.widgets, settings: [...cur.settings, key] };
    set(next);
    save(next);
  },
  markSettings(keys) {
    const cur = get();
    const additions = keys.filter((k) => !cur.settings.includes(k));
    if (additions.length === 0) return;
    const next = { widgets: cur.widgets, settings: [...cur.settings, ...additions] };
    set(next);
    save(next);
  },
}));

/** Loads seen markers and stays in sync across windows. */
export async function syncSeen(): Promise<void> {
  await useSeen.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.seen) void useSeen.getState().load();
  });
}
