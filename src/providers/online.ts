import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet, httpPost } from "./http";

export interface MetricData {
  label: string;
  price: number;
  changePct: number | null;
  currency: string;
}

export const SAMPLE_METRIC: MetricData = {
  label: "BTC / USD",
  price: 94_280,
  changePct: 2.4,
  currency: "USD",
};

const COINGECKO_IDS: Record<string, string> = {
  BTC: "bitcoin",
  ETH: "ethereum",
  SOL: "solana",
  DOGE: "dogecoin",
  ADA: "cardano",
  XRP: "ripple",
};

export const metricProvider: Provider<MetricData> = {
  id: "metric",
  intervalMs: 60_000,
  fetch: async () => {
    const { symbol, customUrl } = useSettings.getState().metric;
    if (customUrl) {
      const res = await httpGet({ url: customUrl });
      ensureOk(res, {});
      const data = JSON.parse(res.body) as { price?: number; value?: number; change?: number; label?: string };
      const price = Number(data.price ?? data.value ?? 0);
      return {
        label: data.label ?? symbol,
        price: Number.isFinite(price) ? price : 0,
        changePct: typeof data.change === "number" ? data.change : null,
        currency: "USD",
      };
    }
    const sym = symbol.toUpperCase() || "BTC";
    const id = COINGECKO_IDS[sym] ?? sym.toLowerCase();
    const res = await httpGet({
      url: `https://api.coingecko.com/api/v3/simple/price?ids=${encodeURIComponent(id)}&vs_currencies=usd&include_24hr_change=true`,
    });
    ensureOk(res, {});
    const json = JSON.parse(res.body) as Record<string, { usd?: number; usd_24h_change?: number }>;
    const entry = json[id];
    if (!entry?.usd) {
      const cb = await httpGet({ url: `https://api.coinbase.com/v2/prices/${encodeURIComponent(sym)}-USD/spot` });
      ensureOk(cb, {});
      const cbJson = JSON.parse(cb.body) as { data?: { amount?: string } };
      return {
        label: `${sym} / USD`,
        price: Number(cbJson.data?.amount ?? 0),
        changePct: null,
        currency: "USD",
      };
    }
    return {
      label: `${sym} / USD`,
      price: entry.usd,
      changePct: typeof entry.usd_24h_change === "number" ? Number(entry.usd_24h_change.toFixed(2)) : null,
      currency: "USD",
    };
  },
};

export interface WallpaperInfo {
  path: string;
  dataUrl: string;
}

export interface WallpaperChoice {
  id: string;
  title: string;
  url: string;
  tab: "unsplash" | "windows" | "macbook";
}

export const UNSPLASH_SECRET = "unsplash";

export const CURATED_WALLPAPERS: WallpaperChoice[] = [
  { id: "win-1", title: "Windows Bloom Blue", url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1920&q=85", tab: "windows" },
  { id: "win-2", title: "Windows Glass Waves", url: "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?w=1920&q=85", tab: "windows" },
  { id: "win-3", title: "Windows Dark Ribbon", url: "https://images.unsplash.com/photo-1614850523459-c2f4c699c52e?w=1920&q=85", tab: "windows" },
  { id: "mac-1", title: "Sonoma Horizon", url: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=1920&q=85", tab: "macbook" },
  { id: "mac-2", title: "Sequoia Mist", url: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=1920&q=85", tab: "macbook" },
  { id: "mac-3", title: "Monterey Dusk", url: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&q=85", tab: "macbook" },
  { id: "un-1", title: "Alpine Dawn", url: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=1920&q=85", tab: "unsplash" },
  { id: "un-2", title: "Aurora Night", url: "https://images.unsplash.com/photo-1531366936337-7c912a4589a7?w=1920&q=85", tab: "unsplash" },
  { id: "un-3", title: "Minimal Dunes", url: "https://images.unsplash.com/photo-1509316975850-ff9c5deb0cd9?w=1920&q=85", tab: "unsplash" },
];

export const SAMPLE_WALLPAPER: WallpaperInfo = {
  path: "C:\\Windows\\Web\\Wallpaper\\Windows\\img0.jpg",
  dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='1' y2='1'%3E%3Cstop offset='0%25' stop-color='%230a84ff'/%3E%3Cstop offset='100%25' stop-color='%235e5ce6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='120' height='120' fill='url(%23g)'/%3E%3C/svg%3E",
};

export const wallpaperProvider: Provider<WallpaperInfo> = {
  id: "wallpaper-gallery",
  intervalMs: 60_000,
  fetch: async () => (await invoke<WallpaperInfo | null>("wallpaper_current")) ?? SAMPLE_WALLPAPER,
};

export async function searchUnsplashWallpapers(query = "landscape"): Promise<WallpaperChoice[]> {
  const res = await httpGet({
    url: `https://api.unsplash.com/search/photos?query=${encodeURIComponent(query)}&orientation=landscape&per_page=9`,
    secret: { id: UNSPLASH_SECRET, header: "Authorization", prefix: "Client-ID " },
  });
  ensureOk(res, { rejected: "Unsplash rejected this Access Key." });
  const parsed = JSON.parse(res.body) as {
    results?: { id: string; alt_description?: string; urls?: { full?: string; regular?: string } }[];
  };
  return (parsed.results ?? [])
    .filter((p) => p.urls?.regular || p.urls?.full)
    .map((p) => ({
      id: p.id,
      title: p.alt_description || "Unsplash photo",
      url: p.urls!.full || p.urls!.regular!,
      tab: "unsplash" as const,
    }));
}

export interface LeetCodeData {
  username: string;
  solved: number;
  easy: number;
  medium: number;
  hard: number;
  streak: number;
  grid: number[];
}

export const SAMPLE_LEETCODE: LeetCodeData = {
  username: "coder",
  solved: 342,
  easy: 148,
  medium: 156,
  hard: 38,
  streak: 19,
  grid: Array.from({ length: 39 }, (_, i) => (i * 7 + 3) % 5),
};

export async function fetchLeetCode(username: string): Promise<LeetCodeData> {
  if (!username) throw { kind: "other", message: "Enter your LeetCode username." };
  const query = `query userProfile($username: String!) {
    matchedUser(username: $username) {
      username
      submitStatsGlobal { acSubmissionNum { difficulty count } }
      userCalendar { streak submissionCalendar }
    }
  }`;
  const res = await httpPost({
    url: "https://leetcode.com/graphql",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables: { username } }),
  });
  ensureOk(res, {});
  const json = JSON.parse(res.body) as {
    data?: {
      matchedUser?: {
        username?: string;
        submitStatsGlobal?: { acSubmissionNum?: { difficulty: string; count: number }[] };
        userCalendar?: { streak?: number; submissionCalendar?: string };
      } | null;
    };
  };
  const user = json.data?.matchedUser;
  if (!user) throw { kind: "notfound", message: `LeetCode user "${username}" not found.` };
  const counts = new Map<string, number>();
  for (const row of user.submitStatsGlobal?.acSubmissionNum ?? []) {
    counts.set(row.difficulty, row.count);
  }
  const cal = JSON.parse(user.userCalendar?.submissionCalendar || "{}") as Record<string, number>;
  const dayMap = new Map<number, number>();
  for (const [sec, cnt] of Object.entries(cal)) {
    dayMap.set(Math.floor(Number(sec) / 86_400), cnt);
  }
  const todayDay = Math.floor(Date.now() / 86_400_000);
  const grid = Array.from({ length: 39 }, (_, i) => {
    const cnt = dayMap.get(todayDay - (38 - i)) ?? 0;
    return cnt === 0 ? 0 : cnt === 1 ? 1 : cnt <= 3 ? 2 : cnt <= 6 ? 3 : 4;
  });

  return {
    username: user.username ?? username,
    solved: counts.get("All") ?? 0,
    easy: counts.get("Easy") ?? 0,
    medium: counts.get("Medium") ?? 0,
    hard: counts.get("Hard") ?? 0,
    streak: user.userCalendar?.streak ?? 0,
    grid,
  };
}

export const leetcodeProvider: Provider<LeetCodeData> = {
  id: "leetcode-stats",
  intervalMs: 30 * 60_000,
  needsSetup: async () => !useSettings.getState().leetcode.username.trim(),
  fetch: () => fetchLeetCode(useSettings.getState().leetcode.username.trim()),
};
