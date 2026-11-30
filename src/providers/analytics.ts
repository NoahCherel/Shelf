import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet, httpPost } from "./http";

export interface AnalyticsSnapshot {
  primaryCount: number;
  changePct: number | null;
  series: number[];
  metrics: { label: string; value: string }[];
}

const hasSecret = (id: string) => invoke<boolean>("secret_has", { id });

const isoDate = (daysAgo: number) => {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return d.toISOString().slice(0, 10);
};

export function pctDelta(curr: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((curr - prev) / prev) * 100);
}

export const DATAFAST_SECRET = "datafast";
export const SAMPLE_DATAFAST: AnalyticsSnapshot = {
  primaryCount: 4820,
  changePct: 14,
  series: [420, 510, 480, 620, 700, 650, 740, 610, 680, 720, 790, 640, 810, 780],
  metrics: [
    { label: "Today", value: "780" },
    { label: "30d sessions", value: "18,420" },
    { label: "Revenue", value: "$2,840" },
    { label: "Conversion", value: "3.2%" },
    { label: "Time on site", value: "2m 18s" },
    { label: "Bounce rate", value: "41%" },
  ],
};

export async function fetchDatafast(): Promise<AnalyticsSnapshot> {
  const end = isoDate(0);
  const start = isoDate(13);
  const res = await httpGet({
    url: `https://datafa.st/api/v1/analytics/timeseries?startAt=${start}&endAt=${end}`,
    secret: { id: DATAFAST_SECRET, header: "Authorization", prefix: "Bearer " },
  });
  ensureOk(res, { rejected: "DataFast rejected this website key (df_…)." });
  const parsed = JSON.parse(res.body) as {
    data?: { visitors?: number; sessions?: number; revenue?: number; bounce_rate?: number }[];
  };
  const rows = parsed.data ?? [];
  const series = rows.map((r) => r.visitors ?? 0);
  const last7 = series.slice(-7).reduce((a, b) => a + b, 0);
  const prev7 = series.slice(-14, -7).reduce((a, b) => a + b, 0);
  const totalSessions = rows.reduce((a, r) => a + (r.sessions ?? r.visitors ?? 0), 0);
  const totalRev = rows.reduce((a, r) => a + (r.revenue ?? 0), 0);
  return {
    primaryCount: last7,
    changePct: pctDelta(last7, prev7),
    series: series.length > 0 ? series : [0],
    metrics: [
      { label: "Today", value: String(series.at(-1) ?? 0) },
      { label: "Sessions", value: totalSessions.toLocaleString() },
      { label: "Revenue", value: `$${Math.round(totalRev).toLocaleString()}` },
    ],
  };
}

export const PLAUSIBLE_SECRET = "plausible";
export const SAMPLE_PLAUSIBLE: AnalyticsSnapshot = {
  primaryCount: 3190,
  changePct: 9,
  series: [380, 410, 440, 460, 420, 510, 570],
  metrics: [
    { label: "Today", value: "570" },
    { label: "On site now", value: "12" },
    { label: "30d visitors", value: "12,480" },
    { label: "Pageviews", value: "34,100" },
    { label: "Bounce rate", value: "44%" },
    { label: "Visit duration", value: "1m 54s" },
  ],
};

export async function fetchPlausible(): Promise<AnalyticsSnapshot> {
  const { domain, host } = useSettings.getState().plausible;
  if (!domain) throw { kind: "other", message: "Enter your Plausible site domain." };
  const base = host.replace(/\/+$/, "");
  const secret = { id: PLAUSIBLE_SECRET, header: "Authorization", prefix: "Bearer " };
  const res = await httpGet({
    url: `${base}/api/v1/stats/timeseries?site_id=${encodeURIComponent(domain)}&period=14d`,
    secret,
  });
  ensureOk(res, { rejected: "Plausible rejected this Stats API key." });
  const parsed = JSON.parse(res.body) as { results?: { visitors?: number }[] };
  const series = (parsed.results ?? []).map((r) => r.visitors ?? 0);
  const last7 = series.slice(-7).reduce((a, b) => a + b, 0);
  const prev7 = series.slice(-14, -7).reduce((a, b) => a + b, 0);
  return {
    primaryCount: last7,
    changePct: pctDelta(last7, prev7),
    series: series.length > 0 ? series : [0],
    metrics: [
      { label: "Today", value: String(series.at(-1) ?? 0) },
      { label: "7d visitors", value: last7.toLocaleString() },
      { label: "14d total", value: series.reduce((a, b) => a + b, 0).toLocaleString() },
    ],
  };
}

export const DUB_SECRET = "dub";
export const SAMPLE_DUB: AnalyticsSnapshot = {
  primaryCount: 1640,
  changePct: 22,
  series: [190, 210, 230, 225, 250, 260, 275],
  metrics: [
    { label: "Today", value: "275" },
    { label: "30d clicks", value: "6,910" },
    { label: "Leads", value: "84" },
    { label: "Sales", value: "19" },
    { label: "Revenue", value: "$1,420" },
  ],
};

export async function fetchDub(): Promise<AnalyticsSnapshot> {
  const secret = { id: DUB_SECRET, header: "Authorization", prefix: "Bearer " };
  const res = await httpGet({ url: "https://api.dub.co/analytics?interval=7d&groupBy=timeseries", secret });
  ensureOk(res, { rejected: "Dub rejected this key (dub_…)." });
  const parsed = JSON.parse(res.body) as { clicks?: number; leads?: number; sales?: number; saleAmount?: number }[];
  const rows = Array.isArray(parsed) ? parsed : [];
  const series = rows.map((r) => r.clicks ?? 0);
  const clicks = series.reduce((a, b) => a + b, 0);
  const leads = rows.reduce((a, r) => a + (r.leads ?? 0), 0);
  const sales = rows.reduce((a, r) => a + (r.sales ?? 0), 0);
  const rev = rows.reduce((a, r) => a + (r.saleAmount ?? 0), 0) / 100;
  return {
    primaryCount: clicks,
    changePct: null,
    series: series.length > 0 ? series : [0],
    metrics: [
      { label: "Today", value: String(series.at(-1) ?? 0) },
      { label: "7d clicks", value: clicks.toLocaleString() },
      { label: "Leads", value: leads.toLocaleString() },
      { label: "Sales", value: sales.toLocaleString() },
      { label: "Revenue", value: `$${Math.round(rev).toLocaleString()}` },
    ],
  };
}

export const GSC_SECRET = "gsc";
export const SAMPLE_GSC: AnalyticsSnapshot = {
  primaryCount: 2480,
  changePct: 11,
  series: [310, 340, 325, 360, 380, 370, 395],
  metrics: [
    { label: "7d clicks", value: "2,480" },
    { label: "Impressions", value: "68,400" },
    { label: "CTR", value: "3.6%" },
    { label: "Avg position", value: "11.4" },
  ],
};

export async function fetchGsc(): Promise<AnalyticsSnapshot> {
  const siteUrl = useSettings.getState().gsc.siteUrl;
  if (!siteUrl) throw { kind: "other", message: "Enter your Search Console site URL." };
  const res = await httpPost({
    url: `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ startDate: isoDate(14), endDate: isoDate(1), dimensions: ["date"] }),
    secret: { id: GSC_SECRET, header: "Authorization", prefix: "Bearer " },
  });
  ensureOk(res, { rejected: "Google Search Console rejected this OAuth token." });
  const parsed = JSON.parse(res.body) as {
    rows?: { clicks?: number; impressions?: number; ctr?: number; position?: number }[];
  };
  const rows = parsed.rows ?? [];
  const series = rows.map((r) => r.clicks ?? 0);
  const last7 = series.slice(-7).reduce((a, b) => a + b, 0);
  const prev7 = series.slice(-14, -7).reduce((a, b) => a + b, 0);
  const imps = rows.slice(-7).reduce((a, r) => a + (r.impressions ?? 0), 0);
  const ctr = rows.length ? (rows.reduce((a, r) => a + (r.ctr ?? 0), 0) / rows.length) * 100 : 0;
  const pos = rows.length ? rows.reduce((a, r) => a + (r.position ?? 0), 0) / rows.length : 0;
  return {
    primaryCount: last7,
    changePct: pctDelta(last7, prev7),
    series: series.length > 0 ? series : [0],
    metrics: [
      { label: "7d clicks", value: last7.toLocaleString() },
      { label: "Impressions", value: imps.toLocaleString() },
      { label: "CTR", value: `${ctr.toFixed(1)}%` },
      { label: "Avg position", value: pos.toFixed(1) },
    ],
  };
}

function makeAnalyticsProvider(id: string, secretId: string, intervalMs: number, fetcher: () => Promise<AnalyticsSnapshot>): Provider<AnalyticsSnapshot> {
  return {
    id,
    intervalMs,
    needsSetup: async () => !(await hasSecret(secretId)),
    fetch: fetcher,
  };
}

export const datafastProvider = makeAnalyticsProvider("datafast-chart", DATAFAST_SECRET, 10 * 60_000, fetchDatafast);
export const plausibleProvider = makeAnalyticsProvider("plausible", PLAUSIBLE_SECRET, 10 * 60_000, fetchPlausible);
export const dubProvider = makeAnalyticsProvider("dub", DUB_SECRET, 10 * 60_000, fetchDub);
export const gscProvider = makeAnalyticsProvider("google-search-console", GSC_SECRET, 15 * 60_000, fetchGsc);
