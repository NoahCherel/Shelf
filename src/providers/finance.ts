import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { fetchRates } from "./currency";
import { ensureOk, httpGet, type HttpRequest, type HttpResponse } from "./http";
import { fetchStripe, STRIPE_SECRET, type StripeData } from "./stripe";

export type RevenueData = StripeData;

const DAY_MS = 86_400_000;
const LINE_DAYS = 14;

export interface RevenueRecord {
  createdMs: number;
  net: number;
}

function localMidnight(ms: number): Date {
  const d = new Date(ms);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export function summarizeRevenue(
  records: RevenueRecord[],
  currency: string,
  nowMs: number,
  testMode: boolean,
): RevenueData {
  const midnight = localMidnight(nowMs).getTime();
  const dayTotals = new Map<number, number>();
  const dayCounts = new Map<number, number>();

  for (const r of records) {
    const then = localMidnight(r.createdMs).getTime();
    const age = Math.round((midnight - then) / DAY_MS);
    dayTotals.set(age, (dayTotals.get(age) ?? 0) + r.net);
    dayCounts.set(age, (dayCounts.get(age) ?? 0) + 1);
  }

  const sum = (map: Map<number, number>, from: number, to: number) => {
    let total = 0;
    for (const [age, v] of map) if (age >= from && age < to) total += v;
    return total;
  };

  const week = sum(dayTotals, 0, 7);
  const before = sum(dayTotals, 7, 14);

  return {
    currency: currency.toUpperCase(),
    today: sum(dayTotals, 0, 1),
    week,
    month30: sum(dayTotals, 0, 30),
    daily: Array.from({ length: LINE_DAYS }, (_, i) => dayTotals.get(LINE_DAYS - 1 - i) ?? 0),
    change: before > 0 ? Math.round(((week - before) / before) * 100) : null,
    testMode,
    payments: {
      today: sum(dayCounts, 0, 1),
      week: sum(dayCounts, 0, 7),
      month30: sum(dayCounts, 0, 30),
    },
  };
}

export const SAMPLE_REVENUE: RevenueData = {
  currency: "USD",
  today: 342,
  week: 2890,
  month30: 11240,
  daily: [620, 740, 510, 890, 940, 680, 1020, 790, 840, 960, 710, 880, 1120, 342],
  change: 18,
  testMode: false,
  payments: { today: 4, week: 31, month30: 118 },
};

const hasSecret = (id: string) => invoke<boolean>("secret_has", { id });

const parseIsoMs = (v: unknown): number => {
  if (typeof v === "number") return v > 1e12 ? v : v * 1000;
  if (typeof v === "string") {
    const t = Date.parse(v);
    if (Number.isFinite(t)) return t;
  }
  return Date.now();
};

const MAX_PAGES = 10;

/** When a list may stop: the widgets show 30 days at most. */
const since = () => Date.now() - 30 * DAY_MS;

/**
 * Every item of a list from its first response on, page after page (10 at most), so a busy month
 * isn't cut at the first 100 sales. A newest-first page that reaches past 30 days ends it early.
 */
async function collectPages<T>(
  first: HttpResponse,
  secret: HttpRequest["secret"],
  read: (body: unknown) => { items: T[]; next: string | null },
  dateOf: (item: T) => number,
  rejected: string,
  headers?: Record<string, string>,
): Promise<T[]> {
  const all: T[] = [];
  let res = first;
  for (let page = 1; ; page++) {
    ensureOk(res, { rejected });
    const { items, next } = read(JSON.parse(res.body));
    all.push(...items);
    const newestFirst = items.length > 1 && dateOf(items[0]) >= dateOf(items[items.length - 1]);
    const reachedOld = newestFirst && dateOf(items[items.length - 1]) < since();
    if (!next || items.length === 0 || reachedOld || page >= MAX_PAGES) return all;
    res = await httpGet({ url: next, headers, secret });
  }
}

/** The same list URL with one query value changed. */
const withParam = (url: string, key: string, value: string) => {
  const u = new URL(url);
  u.searchParams.set(key, value);
  return u.toString();
};

const sinceIso = () => new Date(since()).toISOString();

export const POLAR_SECRET = "polar";
export async function fetchPolar(): Promise<RevenueData> {
  const secret = { id: POLAR_SECRET, header: "Authorization", prefix: "Bearer " };
  const path = "/v1/orders?limit=100&sorting=-created_at&page=1";
  let testMode = false;
  let res = await httpGet({ url: `https://api.polar.sh${path}`, secret });
  if (res.status === 401 || res.status === 403) {
    res = await httpGet({ url: `https://sandbox-api.polar.sh${path}`, secret });
    testMode = true;
  }
  type Order = { created_at?: string; net_amount?: number; amount?: number; currency?: string; refunded?: boolean };
  const firstUrl = `https://${testMode ? "sandbox-api" : "api"}.polar.sh${path}`;
  let page = 1;
  const orders = await collectPages<Order>(
    res,
    secret,
    (body) => {
      const b = body as { items?: Order[]; pagination?: { max_page?: number } };
      page++;
      return { items: b.items ?? [], next: page <= (b.pagination?.max_page ?? 1) ? withParam(firstUrl, "page", String(page)) : null };
    },
    (o) => parseIsoMs(o.created_at),
    "Polar rejected this token. Check metrics:read and orders:read scopes.",
  );
  const items = orders.filter((o) => !o.refunded);
  const currency = (items[0]?.currency ?? "USD").toUpperCase();
  const records: RevenueRecord[] = items.map((o) => ({
    createdMs: parseIsoMs(o.created_at),
    net: (o.net_amount ?? o.amount ?? 0) / 100,
  }));
  return summarizeRevenue(records, currency, Date.now(), testMode);
}

export const DODO_SECRET = "dodo";
export async function fetchDodo(): Promise<RevenueData> {
  const secret = { id: DODO_SECRET, header: "Authorization", prefix: "Bearer " };
  const path = `/payments?page_size=100&page_number=0&created_at_gte=${encodeURIComponent(sinceIso())}`;
  let testMode = false;
  let res = await httpGet({ url: `https://live.dodopayments.com${path}`, secret });
  if (res.status === 401 || res.status === 403) {
    res = await httpGet({ url: `https://test.dodopayments.com${path}`, secret });
    testMode = true;
  }
  type Payment = { created_at?: string; total_amount?: number; settlement_amount?: number; currency?: string; status?: string };
  const firstUrl = `https://${testMode ? "test" : "live"}.dodopayments.com${path}`;
  let page = 0;
  const payments = await collectPages<Payment>(
    res,
    secret,
    (body) => {
      const items = (body as { items?: Payment[] }).items ?? [];
      page++;
      return { items, next: items.length === 100 ? withParam(firstUrl, "page_number", String(page)) : null };
    },
    (p) => parseIsoMs(p.created_at),
    "Dodo Payments rejected this API key.",
  );
  const items = payments.filter((p) => p.status === "succeeded" || !p.status);
  const currency = (items[0]?.currency ?? "USD").toUpperCase();
  const records: RevenueRecord[] = items.map((p) => ({
    createdMs: parseIsoMs(p.created_at),
    net: (p.settlement_amount ?? p.total_amount ?? 0) / 100,
  }));
  return summarizeRevenue(records, currency, Date.now(), testMode);
}

export const SHOPIFY_SECRET = "shopify";
export async function fetchShopify(): Promise<RevenueData> {
  const store = useSettings.getState().finance.shopifyStore.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
  if (!store) {
    throw { kind: "other", message: "Enter your Shopify store domain (e.g. my-shop.myshopify.com)." };
  }
  const secret = { id: SHOPIFY_SECRET, header: "X-Shopify-Access-Token" };
  // since_id pages by id, as Shopify's other paging lives in a header this bridge doesn't pass on.
  const firstUrl = `https://${store}/admin/api/2024-10/orders.json?status=any&limit=250&since_id=0&created_at_min=${encodeURIComponent(sinceIso())}`;
  type Order = { id?: number; created_at?: string; current_total_price?: string; total_price?: string; currency?: string; cancelled_at?: string | null; test?: boolean };
  const all = await collectPages<Order>(
    await httpGet({ url: firstUrl, secret }),
    secret,
    (body) => {
      const items = (body as { orders?: Order[] }).orders ?? [];
      const lastId = items[items.length - 1]?.id;
      return { items, next: items.length === 250 && lastId !== undefined ? withParam(firstUrl, "since_id", String(lastId)) : null };
    },
    (o) => parseIsoMs(o.created_at),
    "Shopify rejected this token. Check read_orders scope.",
  );
  const orders = all.filter((o) => !o.cancelled_at && !o.test);
  const currency = (orders[0]?.currency ?? "USD").toUpperCase();
  const records: RevenueRecord[] = orders.map((o) => ({
    createdMs: parseIsoMs(o.created_at),
    net: Number(o.current_total_price ?? o.total_price ?? 0) || 0,
  }));
  return summarizeRevenue(records, currency, Date.now(), false);
}

export const LEMON_SECRET = "lemon_squeezy";
export async function fetchLemonSqueezy(): Promise<RevenueData> {
  const secret = { id: LEMON_SECRET, header: "Authorization", prefix: "Bearer " };
  const headers = { Accept: "application/vnd.api+json" };
  type Order = { attributes?: { created_at?: string; total_usd?: number; tax_usd?: number; refunded_amount_usd?: number; status?: string; test_mode?: boolean } };
  const all = await collectPages<Order>(
    await httpGet({ url: "https://api.lemonsqueezy.com/v1/orders?page[size]=100", headers, secret }),
    secret,
    (body) => {
      const b = body as { data?: Order[]; links?: { next?: string | null } };
      return { items: b.data ?? [], next: b.links?.next ?? null };
    },
    (o) => parseIsoMs(o.attributes?.created_at),
    "Lemon Squeezy rejected this API key.",
    headers,
  );
  const orders = all.filter((o) => o.attributes?.status === "paid");
  const testMode = orders.some((o) => o.attributes?.test_mode);
  const records: RevenueRecord[] = orders.map((o) => {
    const a = o.attributes!;
    const netCents = (a.total_usd ?? 0) - (a.tax_usd ?? 0) - (a.refunded_amount_usd ?? 0);
    return { createdMs: parseIsoMs(a.created_at), net: netCents / 100 };
  });
  return summarizeRevenue(records, "USD", Date.now(), testMode);
}

export const PADDLE_SECRET = "paddle";
export async function fetchPaddle(): Promise<RevenueData> {
  const secret = { id: PADDLE_SECRET, header: "Authorization", prefix: "Bearer " };
  const path = `/transactions?status=completed&per_page=100&order_by=created_at[DESC]&created_at[GTE]=${encodeURIComponent(sinceIso())}`;
  let testMode = false;
  let res = await httpGet({ url: `https://api.paddle.com${path}`, secret });
  if (res.status === 401 || res.status === 403) {
    res = await httpGet({ url: `https://sandbox-api.paddle.com${path}`, secret });
    testMode = true;
  }
  type Txn = { created_at?: string; currency_code?: string; details?: { totals?: { total?: string; tax?: string; fee?: string } } };
  const txns = await collectPages<Txn>(
    res,
    secret,
    (body) => {
      const b = body as { data?: Txn[]; meta?: { pagination?: { next?: string; has_more?: boolean } } };
      return { items: b.data ?? [], next: b.meta?.pagination?.has_more ? (b.meta.pagination.next ?? null) : null };
    },
    (t) => parseIsoMs(t.created_at),
    "Paddle rejected this key. Check transaction.read permission.",
  );
  const currency = (txns[0]?.currency_code ?? "USD").toUpperCase();
  const records: RevenueRecord[] = txns.map((t) => {
    const tot = Number(t.details?.totals?.total ?? 0);
    const tax = Number(t.details?.totals?.tax ?? 0);
    const fee = Number(t.details?.totals?.fee ?? 0);
    return { createdMs: parseIsoMs(t.created_at), net: (tot - tax - fee) / 100 };
  });
  return summarizeRevenue(records, currency, Date.now(), testMode);
}

export const GUMROAD_SECRET = "gumroad";
export async function fetchGumroad(): Promise<RevenueData> {
  const secret = { id: GUMROAD_SECRET, queryParam: "access_token" };
  const firstUrl = `https://api.gumroad.com/v2/sales?after=${sinceIso().slice(0, 10)}`;
  type Sale = { created_at?: string; price?: number; gumroad_fee?: number; currency?: string; refunded?: boolean; chargedback?: boolean; disputed?: boolean };
  const all = await collectPages<Sale>(
    await httpGet({ url: firstUrl, secret }),
    secret,
    (body) => {
      const b = body as { sales?: Sale[]; next_page_key?: string };
      return { items: b.sales ?? [], next: b.next_page_key ? withParam(firstUrl, "page_key", b.next_page_key) : null };
    },
    (s) => parseIsoMs(s.created_at),
    "Gumroad rejected this access token.",
  );
  const sales = all.filter((s) => !s.refunded && !s.chargedback && !s.disputed);
  const currency = (sales[0]?.currency ?? "USD").toUpperCase();
  const records: RevenueRecord[] = sales.map((s) => ({
    createdMs: parseIsoMs(s.created_at),
    net: ((s.price ?? 0) - (s.gumroad_fee ?? 0)) / 100,
  }));
  return summarizeRevenue(records, currency, Date.now(), false);
}

function makeProvider(id: string, secretId: string, fetcher: () => Promise<RevenueData>): Provider<RevenueData> {
  return {
    id,
    intervalMs: 5 * 60_000,
    needsSetup: async () => !(await hasSecret(secretId)),
    fetch: fetcher,
  };
}

export const polarProvider = makeProvider("polar", POLAR_SECRET, fetchPolar);
export const dodoProvider = makeProvider("dodo", DODO_SECRET, fetchDodo);
export const shopifyProvider = makeProvider("shopify", SHOPIFY_SECRET, fetchShopify);
export const lemonSqueezyProvider = makeProvider("lemon-squeezy", LEMON_SECRET, fetchLemonSqueezy);
export const paddleProvider = makeProvider("paddle", PADDLE_SECRET, fetchPaddle);
export const gumroadProvider = makeProvider("gumroad", GUMROAD_SECRET, fetchGumroad);

export interface TotalRevenueData {
  currency: string;
  month30: number;
  week: number;
  today: number;
  /** inTotal is false for a source in another currency when no exchange rate could be had. */
  sources: { id: string; label: string; month30: number; currency: string; inTotal: boolean }[];
}

export const SAMPLE_TOTAL_REVENUE: TotalRevenueData = {
  currency: "USD",
  month30: 14820,
  week: 3640,
  today: 495,
  sources: [
    { id: "stripe", label: "Stripe", month30: 9420, currency: "USD", inTotal: true },
    { id: "polar", label: "Polar", month30: 5400, currency: "USD", inTotal: true },
  ],
};

const STORE_ENTRIES = [
  { id: "stripe", label: "Stripe", secret: STRIPE_SECRET, fn: fetchStripe },
  { id: "polar", label: "Polar", secret: POLAR_SECRET, fn: fetchPolar },
  { id: "dodo", label: "Dodo Payments", secret: DODO_SECRET, fn: fetchDodo },
  { id: "shopify", label: "Shopify", secret: SHOPIFY_SECRET, fn: fetchShopify },
  { id: "lemon_squeezy", label: "Lemon Squeezy", secret: LEMON_SECRET, fn: fetchLemonSqueezy },
  { id: "paddle", label: "Paddle", secret: PADDLE_SECRET, fn: fetchPaddle },
  { id: "gumroad", label: "Gumroad", secret: GUMROAD_SECRET, fn: fetchGumroad },
];

export function aggregateStoreRevenues(
  entries: { id: string; label: string; data: RevenueData }[],
  targetCurrency: string,
  rates: Record<string, number>,
): TotalRevenueData {
  const target = targetCurrency.toUpperCase();
  const rateOf = (from: string) => {
    const src = from.toUpperCase();
    if (src === target) return 1;
    const rate = rates[src];
    return typeof rate === "number" && rate > 0 ? rate : null;
  };
  let month30 = 0;
  let week = 0;
  let today = 0;
  const sources = entries.map(({ id, label, data }) => {
    // No rate (offline): the source stays out of the total rather than count euros as dollars.
    const rate = rateOf(data.currency);
    if (rate !== null) {
      month30 += data.month30 / rate;
      week += data.week / rate;
      today += data.today / rate;
    }
    return { id, label, month30: data.month30, currency: data.currency, inTotal: rate !== null };
  });
  return { currency: target, month30, week, today, sources };
}

export const totalRevenueProvider: Provider<TotalRevenueData> = {
  id: "total-revenue",
  intervalMs: 5 * 60_000,
  needsSetup: async () => {
    const checks = await Promise.all(STORE_ENTRIES.map((s) => hasSecret(s.secret)));
    return !checks.some(Boolean);
  },
  fetch: async () => {
    const checks = await Promise.all(STORE_ENTRIES.map((s) => hasSecret(s.secret)));
    const active = STORE_ENTRIES.filter((_, i) => checks[i]);
    const results = await Promise.allSettled(active.map((s) => s.fn()));
    const fulfilled: { id: string; label: string; data: RevenueData }[] = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") {
        fulfilled.push({ id: active[i].id, label: active[i].label, data: r.value });
      }
    });
    const targetCurrency = fulfilled[0]?.data.currency ?? "USD";
    const distinct = new Set(fulfilled.map((f) => f.data.currency.toUpperCase()));
    const rates = distinct.size > 1 ? await fetchRates(targetCurrency).catch(() => ({})) : {};
    return aggregateStoreRevenues(fulfilled, targetCurrency, rates);
  },
};
