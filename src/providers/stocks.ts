import { useSettings } from "../core/settings";
import { invoke } from "../core/tauri";
import type { Provider } from "../core/widget";
import { ensureOk, httpGet } from "./http";

export const FINNHUB_SECRET = "finnhub";

export interface StockQuote {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePct: number;
  history: number[];
}

export const SAMPLE_STOCK: StockQuote = {
  symbol: "AAPL",
  name: "Apple Inc.",
  price: 229.45,
  change: 3.12,
  changePct: 1.38,
  history: [218, 220, 219, 221, 223, 222, 224, 226, 225, 227, 228, 226, 229, 229.45],
};

export const SAMPLE_WATCHLIST: StockQuote[] = [
  SAMPLE_STOCK,
  { symbol: "NVDA", name: "NVIDIA", price: 141.2, change: 2.84, changePct: 2.05, history: [132, 135, 138, 141.2] },
  { symbol: "MSFT", name: "Microsoft", price: 424.1, change: -1.45, changePct: -0.34, history: [428, 426, 425, 424.1] },
];

const KNOWN_NAMES: Record<string, string> = {
  AAPL: "Apple Inc.",
  NVDA: "NVIDIA",
  MSFT: "Microsoft",
  GOOGL: "Alphabet",
  AMZN: "Amazon",
  TSLA: "Tesla",
  META: "Meta Platforms",
};

const hasSecret = () => invoke<boolean>("secret_has", { id: FINNHUB_SECRET });

async function fetchQuote(symbol: string, withCandles: boolean): Promise<StockQuote> {
  const sym = symbol.toUpperCase();
  const secret = { id: FINNHUB_SECRET, header: "X-Finnhub-Token" };
  const qRes = await httpGet({
    url: `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(sym)}`,
    secret,
  });
  ensureOk(qRes, { rejected: "Finnhub rejected this API key." });
  const q = JSON.parse(qRes.body) as { c?: number; d?: number; dp?: number; pc?: number };
  const price = q.c ?? 0;
  let history = [q.pc ?? price, price];

  if (withCandles) {
    const to = Math.floor(Date.now() / 1000);
    const from = to - 30 * 86_400;
    const cRes = await httpGet({
      url: `https://finnhub.io/api/v1/stock/candle?symbol=${encodeURIComponent(sym)}&resolution=D&from=${from}&to=${to}`,
      secret,
    });
    if (cRes.status < 400) {
      const c = JSON.parse(cRes.body) as { s?: string; c?: number[] };
      if (c.s === "ok" && Array.isArray(c.c) && c.c.length > 0) {
        history = c.c;
      }
    }
  }

  return {
    symbol: sym,
    name: KNOWN_NAMES[sym] ?? sym,
    price,
    change: q.d ?? 0,
    changePct: q.dp ?? 0,
    history,
  };
}

export async function fetchSingleStock(previous?: StockQuote | null): Promise<StockQuote> {
  const sym = useSettings.getState().stocks.symbol || "AAPL";
  try {
    return await fetchQuote(sym, true);
  } catch (e) {
    if (previous && previous.symbol === sym) return previous;
    throw e;
  }
}

export const stockProvider: Provider<StockQuote> = {
  id: "stock",
  intervalMs: 60_000,
  needsSetup: async () => !(await hasSecret()),
  fetch: (prev) => fetchSingleStock(prev),
};

export const stockWatchlistProvider: Provider<StockQuote[]> = {
  id: "stock-watchlist",
  intervalMs: 60_000,
  needsSetup: async () => !(await hasSecret()),
  fetch: async (prev) => {
    const tickers = useSettings.getState().stocks.watchlist.slice(0, 5);
    try {
      return await Promise.all(tickers.map((t) => fetchQuote(t, false)));
    } catch (e) {
      if (prev && prev.length > 0) return prev;
      throw e;
    }
  },
};
