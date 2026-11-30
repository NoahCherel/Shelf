import { create } from "zustand";
import { STORE } from "../core/names";
import { runNow } from "../core/provider";
import { useSettings } from "../core/settings";
import { invoke, listen } from "../core/tauri";
import type { Provider } from "../core/widget";
import { httpGet } from "./http";

export interface CalendarEvent {
  uid: string;
  title: string;
  startMs: number;
  endMs: number;
  allDay: boolean;
  location?: string;
  source: "local" | "google" | "outlook" | "icloud" | "ical";
}

function sourceOfUrl(url: string): CalendarEvent["source"] {
  const lower = url.toLowerCase();
  if (lower.includes("google.com")) return "google";
  if (lower.includes("outlook") || lower.includes("office365") || lower.includes("live.com")) return "outlook";
  if (lower.includes("icloud.com")) return "icloud";
  return "ical";
}

function parseIcalDate(raw: string, params: string): { ms: number; allDay: boolean } | null {
  const val = raw.trim();
  if (params.includes("VALUE=DATE") || /^\d{8}$/.test(val)) {
    const y = Number(val.slice(0, 4));
    const m = Number(val.slice(4, 6)) - 1;
    const d = Number(val.slice(6, 8));
    return { ms: new Date(y, m, d, 0, 0, 0).getTime(), allDay: true };
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(val);
  if (!m) return null;
  const [, ys, ms, ds, hs, mins, ss, z] = m;
  const time = z
    ? Date.UTC(Number(ys), Number(ms) - 1, Number(ds), Number(hs), Number(mins), Number(ss))
    : new Date(Number(ys), Number(ms) - 1, Number(ds), Number(hs), Number(mins), Number(ss)).getTime();
  return { ms: time, allDay: false };
}

const DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];

function expandRrule(
  base: CalendarEvent,
  rrule: string,
  rangeStartMs: number,
  rangeEndMs: number,
): CalendarEvent[] {
  const parts = Object.fromEntries(rrule.split(";").map((kv) => kv.split("=") as [string, string]));
  const freq = parts.FREQ;
  const interval = Math.max(1, Number(parts.INTERVAL) || 1);
  const count = parts.COUNT ? Number(parts.COUNT) : 200;
  const untilMs = parts.UNTIL ? (parseIcalDate(parts.UNTIL, "")?.ms ?? rangeEndMs) : rangeEndMs;
  const capEnd = Math.min(rangeEndMs, untilMs);
  const byDay = parts.BYDAY ? parts.BYDAY.split(",") : null;
  const duration = Math.max(0, base.endMs - base.startMs);

  const out: CalendarEvent[] = [];
  if (freq !== "DAILY" && freq !== "WEEKLY" && freq !== "MONTHLY") {
    if (base.endMs >= rangeStartMs && base.startMs <= rangeEndMs) out.push(base);
    return out;
  }

  let emitted = 0;
  let cursor = new Date(base.startMs);
  for (let step = 0; step < 400 && emitted < count; step++) {
    const startMs = cursor.getTime();
    if (startMs > capEnd) break;
    const dayCode = DAY_CODES[cursor.getDay()];
    const matchesDay = !byDay || byDay.includes(dayCode);
    if (matchesDay) {
      emitted++;
      const endMs = startMs + duration;
      if (endMs >= rangeStartMs && startMs <= rangeEndMs) {
        out.push({ ...base, uid: `${base.uid}#${startMs}`, startMs, endMs });
      }
    }
    if (freq === "DAILY") cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + interval, cursor.getHours(), cursor.getMinutes(), cursor.getSeconds());
    else if (freq === "WEEKLY") {
      if (byDay) {
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 1, cursor.getHours(), cursor.getMinutes(), cursor.getSeconds());
        if (cursor.getDay() === 0 && interval > 1) cursor = new Date(cursor.getTime() + (interval - 1) * 7 * 86_400_000);
      } else {
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7 * interval, cursor.getHours(), cursor.getMinutes(), cursor.getSeconds());
      }
    } else {
      cursor = new Date(cursor.getFullYear(), cursor.getMonth() + interval, cursor.getDate(), cursor.getHours(), cursor.getMinutes(), cursor.getSeconds());
    }
  }
  return out;
}

export function parseIcs(
  text: string,
  rangeStartMs: number,
  rangeEndMs: number,
  source: CalendarEvent["source"] = "ical",
): CalendarEvent[] {
  const unfolded = text.replace(/\r?\n[ \t]/g, "");
  const lines = unfolded.split(/\r?\n/);
  const events: CalendarEvent[] = [];

  let inEvent = false;
  let uid = "";
  let title = "";
  let location: string | undefined;
  let start: { ms: number; allDay: boolean } | null = null;
  let end: { ms: number; allDay: boolean } | null = null;
  let rrule: string | null = null;

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      uid = "";
      title = "Untitled";
      location = undefined;
      start = null;
      end = null;
      rrule = null;
      continue;
    }
    if (line === "END:VEVENT") {
      inEvent = false;
      if (!start) continue;
      const endMs = end ? end.ms : start.allDay ? start.ms + 86_400_000 : start.ms + 3_600_000;
      const base: CalendarEvent = {
        uid: uid || `${start.ms}-${title}`,
        title,
        startMs: start.ms,
        endMs,
        allDay: start.allDay,
        location,
        source,
      };
      if (rrule) events.push(...expandRrule(base, rrule, rangeStartMs, rangeEndMs));
      else if (base.endMs >= rangeStartMs && base.startMs <= rangeEndMs) events.push(base);
      continue;
    }
    if (!inEvent) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const rawKey = line.slice(0, colon);
    const val = line.slice(colon + 1).replace(/\\n/g, " ").replace(/\\,/g, ",");
    const [prop, ...paramParts] = rawKey.split(";");
    const params = paramParts.join(";");
    if (prop === "UID") uid = val.trim();
    else if (prop === "SUMMARY") title = val.trim() || "Untitled";
    else if (prop === "LOCATION") location = val.trim() || undefined;
    else if (prop === "DTSTART") start = parseIcalDate(val, params);
    else if (prop === "DTEND") end = parseIcalDate(val, params);
    else if (prop === "RRULE") rrule = val.trim();
  }
  return events;
}

interface LocalCalendarStore {
  events: CalendarEvent[];
  load(): Promise<void>;
  addEvent(title: string, date: string, time?: string): void;
  removeEvent(uid: string): void;
}

function saveLocal(events: CalendarEvent[]) {
  invoke("store_save", { name: STORE.calendar, value: events }).catch(() => {});
}

export const useLocalEvents = create<LocalCalendarStore>((set, get) => ({
  events: [],
  async load() {
    const saved = (await invoke<CalendarEvent[] | null>("store_load", { name: STORE.calendar }).catch(() => null)) ?? null;
    if (Array.isArray(saved)) set({ events: saved });
  },
  addEvent(title, date, time) {
    const trimmed = title.trim();
    if (!trimmed || !date) return;
    const allDay = !time;
    const startMs = allDay ? new Date(`${date}T00:00:00`).getTime() : new Date(`${date}T${time}`).getTime();
    const endMs = allDay ? startMs + 86_400_000 : startMs + 3_600_000;
    const ev: CalendarEvent = {
      uid: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: trimmed,
      startMs,
      endMs,
      allDay,
      source: "local",
    };
    const events = [...get().events, ev];
    set({ events });
    saveLocal(events);
    runNow(calendarProvider);
  },
  removeEvent(uid) {
    const events = get().events.filter((e) => e.uid !== uid);
    set({ events });
    saveLocal(events);
    runNow(calendarProvider);
  },
}));

export async function syncCalendar(): Promise<void> {
  await useLocalEvents.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.calendar) void useLocalEvents.getState().load();
  });
}

export const SAMPLE_EVENTS: CalendarEvent[] = [
  {
    uid: "sample-1",
    title: "Design Review",
    startMs: Date.now() + 23 * 60_000,
    endMs: Date.now() + 83 * 60_000,
    allDay: false,
    source: "google",
  },
  {
    uid: "sample-2",
    title: "Product Sync",
    startMs: Date.now() + 140 * 60_000,
    endMs: Date.now() + 180 * 60_000,
    allDay: false,
    source: "outlook",
  },
];

export const calendarProvider: Provider<CalendarEvent[]> = {
  id: "calendar",
  intervalMs: 15 * 60_000,
  fetch: async () => {
    const now = new Date();
    const rangeStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).getTime();
    const rangeEnd = new Date(now.getFullYear(), now.getMonth() + 2, 0, 23, 59, 59).getTime();
    const urls = useSettings.getState().calendar.icalUrls;
    const remote: CalendarEvent[] = [];
    for (const url of urls) {
      try {
        const res = await httpGet({ url });
        if (res.status < 400) {
          remote.push(...parseIcs(res.body, rangeStart, rangeEnd, sourceOfUrl(url)));
        }
      } catch {
        // Keep local events and other feeds working if one feed is offline.
      }
    }
    const local = useLocalEvents.getState().events;
    return [...local, ...remote].sort((a, b) => a.startMs - b.startMs);
  },
};

useSettings.subscribe((now, prev) => {
  if (now.calendar.icalUrls.join("|") !== prev.calendar.icalUrls.join("|")) runNow(calendarProvider);
});
