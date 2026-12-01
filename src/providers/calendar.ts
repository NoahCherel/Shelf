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

/** A time as the feed wrote it: its clock fields (kept in a UTC Date) and the clock they belong to. */
interface IcalTime {
  wall: number;
  /** "utc", "local" (no zone given, and all-day dates) or an IANA zone such as "Europe/Paris". */
  zone: string;
  allDay: boolean;
}

function parseIcalTime(raw: string, params: string): IcalTime | null {
  const val = raw.trim();
  if (/VALUE=DATE(;|$)/.test(params) || /^\d{8}$/.test(val)) {
    const wall = Date.UTC(Number(val.slice(0, 4)), Number(val.slice(4, 6)) - 1, Number(val.slice(6, 8)));
    return Number.isNaN(wall) ? null : { wall, zone: "local", allDay: true };
  }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})(Z?)$/.exec(val);
  if (!m) return null;
  const wall = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
  const tzid = /TZID=("?)([^";]+)\1/.exec(params)?.[2];
  return { wall, zone: m[7] ? "utc" : (tzid ?? "local"), allDay: false };
}

const zoneFormats = new Map<string, Intl.DateTimeFormat>();

/** How far `zone`'s clocks are ahead of UTC at `utcMs`. Throws for a zone the browser doesn't know. */
function zoneOffset(utcMs: number, zone: string): number {
  let format = zoneFormats.get(zone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-US", {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    });
    zoneFormats.set(zone, format);
  }
  const p = Object.fromEntries(format.formatToParts(new Date(utcMs)).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utcMs;
}

/** The real moment a feed's clock time stands for. */
// shortcut: a zone the browser doesn't know (Outlook's Windows names such as "Romance Standard Time")
// reads as this PC's clock; map those names to IANA ones if Outlook feeds in another zone matter.
function instantOf(wall: number, zone: string): number {
  if (zone === "utc") return wall;
  const d = new Date(wall);
  const local = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()).getTime();
  if (zone === "local") return local;
  try {
    return wall - zoneOffset(wall - zoneOffset(wall, zone), zone);
  } catch {
    return local;
  }
}

const DAY = 86_400_000;
const DAY_CODES = ["SU", "MO", "TU", "WE", "TH", "FR", "SA"];
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

/**
 * The clock times of a series, oldest first, from the period holding `fromWall` on (from the very
 * first period when a COUNT has to be counted). FREQ DAILY to YEARLY, with BYDAY (and its "1MO" /
 * "-1FR" form for months) and BYMONTHDAY; other rule parts are ignored.
 */
function* recurrences(startWall: number, rule: Record<string, string>, fromWall: number): Generator<number> {
  const freq = rule.FREQ;
  const interval = Math.max(1, Number(rule.INTERVAL) || 1);
  const s = new Date(startWall);
  const [sy, sm, sd] = [s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate()];
  const at = (y: number, m: number, d: number) => Date.UTC(y, m, d, s.getUTCHours(), s.getUTCMinutes(), s.getUTCSeconds());
  const byDay = (rule.BYDAY ?? "")
    .split(",")
    .map((t) => /^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/.exec(t.trim()))
    .filter((x): x is RegExpExecArray => x !== null)
    .map((x) => ({ nth: x[1] ? Number(x[1]) : 0, day: DAY_CODES.indexOf(x[2]) }));
  const byMonthDay = (rule.BYMONTHDAY ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n !== 0);
  const startDay = at(sy, sm, sd);
  const weekStart = startDay - ((s.getUTCDay() + 6) % 7) * DAY;

  const f = new Date(fromWall);
  const between =
    freq === "DAILY"
      ? Math.floor((fromWall - startDay) / DAY)
      : freq === "WEEKLY"
        ? Math.floor((fromWall - weekStart) / (7 * DAY))
        : freq === "MONTHLY"
          ? (f.getUTCFullYear() - sy) * 12 + f.getUTCMonth() - sm
          : f.getUTCFullYear() - sy;
  const first = rule.COUNT ? 0 : Math.max(0, Math.floor(between / interval) - 1);

  for (let k = first; k < first + 50_000; k++) {
    const n = k * interval;
    let walls: number[] = [];
    if (freq === "DAILY") {
      const wall = startDay + n * DAY;
      if (byDay.length === 0 || byDay.some((b) => b.day === new Date(wall).getUTCDay())) walls = [wall];
    } else if (freq === "WEEKLY") {
      const days = byDay.length ? byDay.map((b) => (b.day + 6) % 7) : [(s.getUTCDay() + 6) % 7];
      walls = [...new Set(days)].sort((a, b) => a - b).map((d) => weekStart + (n * 7 + d) * DAY);
    } else if (freq === "MONTHLY") {
      const y = sy + Math.floor((sm + n) / 12);
      const m = (sm + n) % 12;
      const last = daysIn(y, m);
      if (byDay.length) {
        for (const b of byDay) {
          const firstOfKind = 1 + ((b.day - new Date(Date.UTC(y, m, 1)).getUTCDay() + 7) % 7);
          const all = Array.from({ length: 5 }, (_, i) => firstOfKind + i * 7).filter((d) => d <= last);
          const picked = b.nth === 0 ? all : [b.nth > 0 ? all[b.nth - 1] : all[all.length + b.nth]];
          walls.push(...picked.filter((d): d is number => d !== undefined).map((d) => at(y, m, d)));
        }
      } else {
        const days = byMonthDay.length ? byMonthDay.map((d) => (d > 0 ? d : last + 1 + d)) : [sd];
        walls = days.filter((d) => d >= 1 && d <= last).map((d) => at(y, m, d));
      }
      walls.sort((a, b) => a - b);
    } else if (freq === "YEARLY") {
      const y = sy + n;
      if (sd <= daysIn(y, sm)) walls = [at(y, sm, sd)];
    } else {
      return;
    }
    for (const wall of walls) if (wall >= startWall) yield wall;
  }
}

interface RawEvent {
  uid: string;
  title: string;
  location?: string;
  start: IcalTime | null;
  end: IcalTime | null;
  rrule: string | null;
  exdates: number[];
  recurrenceId: number | null;
  cancelled: boolean;
}

function readEvents(text: string): RawEvent[] {
  const lines = text.replace(/\r?\n[ \t]/g, "").split(/\r?\n/);
  const events: RawEvent[] = [];
  let ev: RawEvent | null = null;
  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      ev = { uid: "", title: "Untitled", start: null, end: null, rrule: null, exdates: [], recurrenceId: null, cancelled: false };
      continue;
    }
    if (line === "END:VEVENT") {
      if (ev) events.push(ev);
      ev = null;
      continue;
    }
    if (!ev) continue;
    const colon = line.indexOf(":");
    if (colon < 0) continue;
    const [prop, ...paramParts] = line.slice(0, colon).split(";");
    const params = paramParts.join(";");
    const val = line.slice(colon + 1).replace(/\\n/gi, " ").replace(/\\([,;\\])/g, "$1");
    const timeOf = (v: string) => {
      const t = parseIcalTime(v, params);
      return t ? instantOf(t.wall, t.zone) : null;
    };
    if (prop === "UID") ev.uid = val.trim();
    else if (prop === "SUMMARY") ev.title = val.trim() || "Untitled";
    else if (prop === "LOCATION") ev.location = val.trim() || undefined;
    else if (prop === "DTSTART") ev.start = parseIcalTime(val, params);
    else if (prop === "DTEND") ev.end = parseIcalTime(val, params);
    else if (prop === "RRULE") ev.rrule = val.trim();
    else if (prop === "STATUS") ev.cancelled = val.trim().toUpperCase() === "CANCELLED";
    else if (prop === "RECURRENCE-ID") ev.recurrenceId = timeOf(val);
    else if (prop === "EXDATE") ev.exdates.push(...val.split(",").map(timeOf).filter((t): t is number => t !== null));
  }
  return events;
}

export function parseIcs(
  text: string,
  rangeStartMs: number,
  rangeEndMs: number,
  source: CalendarEvent["source"] = "ical",
): CalendarEvent[] {
  const raw = readEvents(text);
  // A moved or cancelled meeting comes as its own VEVENT naming the occurrence it replaces.
  const replaced = new Map<string, Set<number>>();
  for (const ev of raw) {
    if (ev.recurrenceId === null) continue;
    if (!replaced.has(ev.uid)) replaced.set(ev.uid, new Set());
    replaced.get(ev.uid)!.add(ev.recurrenceId);
  }

  const out: CalendarEvent[] = [];
  const inRange = (e: CalendarEvent) => e.endMs >= rangeStartMs && e.startMs <= rangeEndMs;
  for (const ev of raw) {
    const start = ev.start;
    if (!start || ev.cancelled) continue;
    const zone = start.allDay ? "local" : start.zone;
    const startMs = instantOf(start.wall, zone);
    const endMs = ev.end ? instantOf(ev.end.wall, ev.end.allDay ? "local" : ev.end.zone) : startMs + (start.allDay ? DAY : 3_600_000);
    const base: CalendarEvent = {
      uid: ev.uid || `${startMs}-${ev.title}`,
      title: ev.title,
      startMs,
      endMs,
      allDay: start.allDay,
      location: ev.location,
      source,
    };
    if (!ev.rrule || ev.recurrenceId !== null) {
      if (inRange(base)) out.push(base);
      continue;
    }

    const rule = Object.fromEntries(ev.rrule.split(";").map((kv) => kv.split("=") as [string, string]));
    const count = rule.COUNT ? Number(rule.COUNT) : Infinity;
    const until = rule.UNTIL ? parseIcalTime(rule.UNTIL, "") : null;
    const untilMs = until ? (until.allDay ? instantOf(until.wall + DAY - 1, "local") : instantOf(until.wall, until.zone)) : Infinity;
    const skip = new Set([...ev.exdates, ...(replaced.get(ev.uid) ?? [])]);
    const duration = Math.max(0, endMs - startMs);
    let emitted = 0;
    // Two days early, so no time zone can push a meeting at the range's start out of it.
    for (const wall of recurrences(start.wall, rule, rangeStartMs - 2 * DAY)) {
      const occStart = instantOf(wall, zone);
      if (occStart > rangeEndMs || occStart > untilMs || emitted >= count) break;
      emitted++;
      if (skip.has(occStart)) continue;
      const occ = { ...base, uid: `${base.uid}#${occStart}`, startMs: occStart, endMs: occStart + duration };
      if (inRange(occ)) out.push(occ);
    }
  }
  return out;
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

/** A meeting starting `from` minutes after whenever it's read, so the sample always reads "in 23 min". */
const sampleEvent = (uid: string, title: string, from: number, to: number, source: CalendarEvent["source"]): CalendarEvent => ({
  uid,
  title,
  get startMs() {
    return Date.now() + from * 60_000;
  },
  get endMs() {
    return Date.now() + to * 60_000;
  },
  allDay: false,
  source,
});

export const SAMPLE_EVENTS: CalendarEvent[] = [
  sampleEvent("sample-1", "Design Review", 23, 83, "google"),
  sampleEvent("sample-2", "Product Sync", 140, 180, "outlook"),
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
