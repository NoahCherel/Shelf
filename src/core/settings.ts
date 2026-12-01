import { STORE } from "./names";
import { create } from "zustand";
import { invoke, listen } from "./tauri";
import { STYLES, type ClearMaterial, type StyleName } from "../design/theme";

const VERSION = 1;

export interface WorldCity {
  label: string;
  code: string;
  timeZone: string;
}

export const DEFAULT_WORLD_CITIES: WorldCity[] = [
  { label: "New York", code: "NYC", timeZone: "America/New_York" },
  { label: "London", code: "LON", timeZone: "Europe/London" },
  { label: "Tokyo", code: "TYO", timeZone: "Asia/Tokyo" },
];

export interface SettingsData {
  style: StyleName;
  /** What Clear's widgets are made of, with no bar behind them. */
  clearMaterial: ClearMaterial;
  theme: "auto" | "dark" | "light";
  /** A colour, "album" to follow the cover of what's playing, or null for the default. */
  accent: string | null;
  size: number;
  hour24: boolean;
  seconds: boolean;
  taskbarMode: "hidden" | "autohide";
  lockDock: boolean;
  /** Apps swell under the pointer, as on a Mac. */
  magnify: boolean;
  /** A few apps closed lately stay after a divider, as on a Mac. */
  recentApps: boolean;
  /** Over other windows, reserving nothing. Otherwise maximized windows stop above the dock. */
  floatOverWindows: boolean;
  /** Logical px between the dock and its edge of the screen. */
  edgeGap: number;
  edge: "bottom" | "top";
  /** Where a pill sits along its edge: 0 at the left end, 1 at the right. */
  pillAt: number;
  /** A pill as wide as its contents, or the whole edge like the taskbar. */
  dockWidth: "pill" | "full";
  /** The space between widgets, in hundredths of a tile's height. */
  spacing: number;
  /** Slides away when not in use, and back when the pointer touches its edge. */
  autoHide: boolean;
  /** With auto-hide: stays up while the desktop is in front. */
  showOnDesktop: boolean;
  /** The dock sits on one chosen screen, on every screen, or moves to the screen whose edge the pointer is held at. */
  display: "single" | "all" | "follow";
  /** The chosen screen's id, which survives unplugging it; null for the main screen. */
  displayMonitor: string | null;
  /** An app's name in a bubble when hovering it. */
  hoverNames: boolean;
  /** The dock shows in screenshots and screen sharing, at the cost of the glass. */
  visibleInCaptures: boolean;
  /** Pictures of an open app's windows when hovering it. */
  previews: boolean;
  /** Logical px a pill was narrowed to by its ends, scrolling for the rest; null for its natural width. */
  narrowWidth: number | null;
  weather: { city: string };
  github: { user: string };
  worldClocks: { cities: WorldCity[] };
  /** Every alert waits out these hours, "HH:MM" in local time; they can run past midnight. */
  quietHours: { on: boolean; from: string; to: string };
  /** The sound alerts play, one of Windows' own, or none. */
  alertTone: AlertTone;
  /** One switch per automation. */
  automations: { aiLimits: boolean; reviewTodos: boolean; meetingPause: boolean; renewals: boolean; screenTimeSummary: boolean };
  /** Screen Time widget preferences. */
  screenTime: { pinnedApp: string | null; trackWebsites: boolean; dailySummaryTime: string };
  /** Finance widgets preferences. */
  finance: { monthlyGoal: number; shopifyStore: string };
  /** Analytics widgets preferences. */
  plausible: { domain: string; host: string };
  gsc: { siteUrl: string };
  /** Developer widgets preferences. */
  supabase: { projectRef: string };
  /** Online & Mail widgets preferences. */
  metric: { symbol: string; customUrl: string };
  leetcode: { username: string };
  wallpaper: { schedule: "manual" | "daily" | "weekly" };
  /** Social widgets handles. */
  social: { xHandle: string; tiktokHandle: string; youtubeHandle: string; instagramHandle: string };
  /** Stocks widgets preferences. */
  stocks: { symbol: string; watchlist: string[] };
  /** iCal feed URLs for the Calendar widget. */
  calendar: { icalUrls: string[] };
  /** Tag name of an update notice the user dismissed from About. */
  dismissedUpdate: string | null;
  /** Temperature unit for Temperature widget and card. */
  tempUnit: "C" | "F";
  /** Currency converter pair and amount. */
  currency: { from: string; to: string; amount: number };
}

export const ALERT_TONES = ["none", "notify", "calendar", "chimes", "ding", "tada", "alarm"] as const;
export type AlertTone = (typeof ALERT_TONES)[number];

const SIZE_MIN = 40;
const SIZE_MAX = 62;
const GAP_MAX = 24;
const SPACING_MAX = 24;

export function defaults(): SettingsData {
  return {
    style: "liquid",
    clearMaterial: "frosted",
    theme: "auto",
    accent: null,
    size: 50,
    hour24: Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12 === false,
    seconds: true,
    taskbarMode: "hidden",
    lockDock: false,
    magnify: false,
    recentApps: true,
    floatOverWindows: true,
    edgeGap: 6,
    edge: "bottom",
    pillAt: 0.5,
    dockWidth: "pill",
    spacing: 4,
    autoHide: false,
    showOnDesktop: false,
    display: "single",
    displayMonitor: null,
    narrowWidth: null,
    hoverNames: true,
    visibleInCaptures: false,
    previews: true,
    weather: { city: "" },
    github: { user: "" },
    worldClocks: { cities: DEFAULT_WORLD_CITIES.map((c) => ({ ...c })) },
    quietHours: { on: false, from: "22:00", to: "08:00" },
    alertTone: "notify",
    automations: { aiLimits: true, reviewTodos: false, meetingPause: true, renewals: true, screenTimeSummary: true },
    screenTime: { pinnedApp: null, trackWebsites: false, dailySummaryTime: "18:00" },
    finance: { monthlyGoal: 15000, shopifyStore: "" },
    plausible: { domain: "", host: "https://plausible.io" },
    gsc: { siteUrl: "" },
    supabase: { projectRef: "" },
    metric: { symbol: "BTC", customUrl: "" },
    leetcode: { username: "" },
    wallpaper: { schedule: "manual" },
    social: { xHandle: "", tiktokHandle: "", youtubeHandle: "", instagramHandle: "" },
    stocks: { symbol: "AAPL", watchlist: ["AAPL", "NVDA", "MSFT"] },
    calendar: { icalUrls: [] },
    dismissedUpdate: null,
    tempUnit: "C",
    currency: { from: "USD", to: "EUR", amount: 100 },
  };
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const oneOf = <T,>(v: unknown, options: readonly T[], fallback: T): T => (options.includes(v as T) ? (v as T) : fallback);
const bool = (v: unknown, fallback: boolean) => (typeof v === "boolean" ? v : fallback);
const text = (v: unknown, fallback: string) => (typeof v === "string" ? v : fallback);
const clock = (v: unknown, fallback: string) => (typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : fallback);

function validTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

function sanitizeCities(raw: unknown): WorldCity[] {
  if (!Array.isArray(raw)) return DEFAULT_WORLD_CITIES.map((c) => ({ ...c }));
  const valid: WorldCity[] = [];
  for (const item of raw) {
    if (!isObject(item)) continue;
    if (typeof item.label !== "string" || typeof item.code !== "string" || typeof item.timeZone !== "string") continue;
    if (!item.label.trim() || !item.code.trim() || !validTimeZone(item.timeZone)) continue;
    valid.push({ label: item.label.trim(), code: item.code.trim().slice(0, 4).toUpperCase(), timeZone: item.timeZone });
  }
  return valid.length > 0 ? valid.slice(0, 3) : DEFAULT_WORLD_CITIES.map((c) => ({ ...c }));
}

/** Each key falls back on its own, so one bad value can't cost the others. */
export function sanitize(raw: unknown): SettingsData {
  const d = defaults();
  if (!isObject(raw)) return d;
  const weather = isObject(raw.weather) ? raw.weather : {};
  const github = isObject(raw.github) ? raw.github : {};
  const worldClocks = isObject(raw.worldClocks) ? raw.worldClocks : {};
  const currency = isObject(raw.currency) ? raw.currency : {};
  const calendar = isObject(raw.calendar) ? raw.calendar : {};
  const quiet = isObject(raw.quietHours) ? raw.quietHours : {};
  const automations = isObject(raw.automations) ? raw.automations : {};
  const screenTime = isObject(raw.screenTime) ? raw.screenTime : {};
  const finance = isObject(raw.finance) ? raw.finance : {};
  const plausible = isObject(raw.plausible) ? raw.plausible : {};
  const gsc = isObject(raw.gsc) ? raw.gsc : {};
  const supabase = isObject(raw.supabase) ? raw.supabase : {};
  const metric = isObject(raw.metric) ? raw.metric : {};
  const leetcode = isObject(raw.leetcode) ? raw.leetcode : {};
  const wallpaper = isObject(raw.wallpaper) ? raw.wallpaper : {};
  const social = isObject(raw.social) ? raw.social : {};
  const stocks = isObject(raw.stocks) ? raw.stocks : {};
  return {
    style: oneOf(raw.style, STYLES, d.style),
    clearMaterial: oneOf(raw.clearMaterial, ["black", "white", "frosted"] as const, d.clearMaterial),
    theme: oneOf(raw.theme, ["auto", "dark", "light"] as const, d.theme),
    accent: raw.accent === "album" || (typeof raw.accent === "string" && /^#[0-9a-f]{6}$/i.test(raw.accent)) ? raw.accent : null,
    size: typeof raw.size === "number" && Number.isFinite(raw.size) ? Math.min(SIZE_MAX, Math.max(SIZE_MIN, raw.size)) : d.size,
    hour24: bool(raw.hour24, d.hour24),
    seconds: bool(raw.seconds, d.seconds),
    taskbarMode: oneOf(raw.taskbarMode, ["hidden", "autohide"] as const, d.taskbarMode),
    lockDock: bool(raw.lockDock, d.lockDock),
    magnify: bool(raw.magnify, d.magnify),
    recentApps: bool(raw.recentApps, d.recentApps),
    floatOverWindows: bool(raw.floatOverWindows, d.floatOverWindows),
    edgeGap: typeof raw.edgeGap === "number" && Number.isFinite(raw.edgeGap) ? Math.min(GAP_MAX, Math.max(0, raw.edgeGap)) : d.edgeGap,
    edge: oneOf(raw.edge, ["bottom", "top"] as const, d.edge),
    pillAt: typeof raw.pillAt === "number" && Number.isFinite(raw.pillAt) ? Math.min(1, Math.max(0, raw.pillAt)) : d.pillAt,
    dockWidth: oneOf(raw.dockWidth, ["pill", "full"] as const, d.dockWidth),
    spacing: typeof raw.spacing === "number" && Number.isFinite(raw.spacing) ? Math.min(SPACING_MAX, Math.max(0, raw.spacing)) : d.spacing,
    autoHide: bool(raw.autoHide, d.autoHide),
    showOnDesktop: bool(raw.showOnDesktop, d.showOnDesktop),
    display: oneOf(raw.display, ["single", "all", "follow"] as const, d.display),
    displayMonitor: typeof raw.displayMonitor === "string" ? raw.displayMonitor : null,
    hoverNames: bool(raw.hoverNames, d.hoverNames),
    visibleInCaptures: bool(raw.visibleInCaptures, d.visibleInCaptures),
    previews: bool(raw.previews, d.previews),
    narrowWidth: typeof raw.narrowWidth === "number" && Number.isFinite(raw.narrowWidth) ? Math.max(SIZE_MIN, raw.narrowWidth) : null,
    weather: { city: text(weather.city, d.weather.city) },
    github: { user: text(github.user, d.github.user) },
    worldClocks: { cities: sanitizeCities(worldClocks.cities) },
    quietHours: { on: bool(quiet.on, d.quietHours.on), from: clock(quiet.from, d.quietHours.from), to: clock(quiet.to, d.quietHours.to) },
    alertTone: oneOf(raw.alertTone, ALERT_TONES, d.alertTone),
    automations: {
      aiLimits: bool(automations.aiLimits, d.automations.aiLimits),
      reviewTodos: bool(automations.reviewTodos, d.automations.reviewTodos),
      meetingPause: bool(automations.meetingPause, d.automations.meetingPause),
      renewals: bool(automations.renewals, d.automations.renewals),
      screenTimeSummary: bool(automations.screenTimeSummary, d.automations.screenTimeSummary),
    },
    screenTime: {
      pinnedApp: typeof screenTime.pinnedApp === "string" && screenTime.pinnedApp.trim() ? screenTime.pinnedApp.trim() : null,
      trackWebsites: bool(screenTime.trackWebsites, d.screenTime.trackWebsites),
      dailySummaryTime: clock(screenTime.dailySummaryTime, d.screenTime.dailySummaryTime),
    },
    finance: {
      monthlyGoal:
        typeof finance.monthlyGoal === "number" && Number.isFinite(finance.monthlyGoal) && finance.monthlyGoal > 0
          ? finance.monthlyGoal
          : d.finance.monthlyGoal,
      shopifyStore: text(finance.shopifyStore, d.finance.shopifyStore).trim(),
    },
    plausible: {
      domain: text(plausible.domain, d.plausible.domain).trim(),
      host: text(plausible.host, d.plausible.host).trim() || d.plausible.host,
    },
    gsc: {
      siteUrl: text(gsc.siteUrl, d.gsc.siteUrl).trim(),
    },
    supabase: {
      projectRef: text(supabase.projectRef, d.supabase.projectRef).trim(),
    },
    metric: {
      symbol: text(metric.symbol, d.metric.symbol).trim().toUpperCase() || "BTC",
      customUrl: text(metric.customUrl, d.metric.customUrl).trim(),
    },
    leetcode: {
      username: text(leetcode.username, d.leetcode.username).trim(),
    },
    wallpaper: {
      schedule: oneOf(wallpaper.schedule, ["manual", "daily", "weekly"] as const, d.wallpaper.schedule),
    },
    social: {
      xHandle: text(social.xHandle, d.social.xHandle).replace(/^@/, "").trim(),
      tiktokHandle: text(social.tiktokHandle, d.social.tiktokHandle).replace(/^@/, "").trim(),
      youtubeHandle: text(social.youtubeHandle, d.social.youtubeHandle).replace(/^@/, "").trim(),
      instagramHandle: text(social.instagramHandle, d.social.instagramHandle).replace(/^@/, "").trim(),
    },
    stocks: {
      symbol: text(stocks.symbol, d.stocks.symbol).trim().toUpperCase() || "AAPL",
      watchlist: Array.isArray(stocks.watchlist)
        ? stocks.watchlist
            .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
            .map((s) => s.trim().toUpperCase())
            .slice(0, 5)
        : d.stocks.watchlist,
    },
    calendar: {
      icalUrls: Array.isArray(calendar.icalUrls)
        ? calendar.icalUrls.filter((u): u is string => typeof u === "string" && /^https?:\/\//i.test(u.trim())).map((u) => u.trim())
        : [],
    },
    dismissedUpdate: typeof raw.dismissedUpdate === "string" && raw.dismissedUpdate.trim() ? raw.dismissedUpdate.trim() : null,
    tempUnit: oneOf(raw.tempUnit, ["C", "F"] as const, d.tempUnit),
    currency: {
      from: typeof currency.from === "string" && /^[A-Z]{3}$/.test(currency.from) ? currency.from : d.currency.from,
      to: typeof currency.to === "string" && /^[A-Z]{3}$/.test(currency.to) ? currency.to : d.currency.to,
      amount: typeof currency.amount === "number" && Number.isFinite(currency.amount) && currency.amount >= 0 ? currency.amount : d.currency.amount,
    },
  };
}

interface Settings extends SettingsData {
  update(patch: Partial<SettingsData>): void;
  load(): Promise<void>;
}

function dataOf(s: Settings): SettingsData {
  const { update: _update, load: _load, ...data } = s;
  return data;
}

export const useSettings = create<Settings>((set, get) => ({
  ...defaults(),
  update(patch) {
    set(patch);
    invoke("store_save", { name: STORE.settings, value: { version: VERSION, ...dataOf(get()) } }).catch(() => {});
  },
  async load() {
    const saved = await invoke("store_load", { name: STORE.settings }).catch(() => null);
    set(sanitize(saved));
  },
}));

/** Loads settings and follows changes made in other windows. */
export async function syncSettings(): Promise<void> {
  await useSettings.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.settings) useSettings.getState().load();
  });
}
