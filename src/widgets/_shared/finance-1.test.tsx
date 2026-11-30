import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { aggregateStoreRevenues, fetchPaddle, SAMPLE_REVENUE, SAMPLE_TOTAL_REVENUE, summarizeRevenue } from "../../providers/finance";
import { invoke } from "../../core/tauri";
import { DodoTile } from "../dodo-payments";
import { PolarChartTile } from "../polar-chart";
import { PolarTile } from "../polar";
import { ShopifyTile } from "../shopify";
import { TotalRevenueCard, TotalRevenueTile } from "../total-revenue";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Finance 6.1 widgets", () => {
  beforeEach(() => {
    useSettings.setState({ ...defaults() });
  });

  it("leaves a source out of the total when its currency has no exchange rate", () => {
    const data = (currency: string, month30: number) => ({ ...SAMPLE_REVENUE, currency, month30, week: 0, today: 0 });
    const total = aggregateStoreRevenues(
      [
        { id: "stripe", label: "Stripe", data: data("EUR", 1000) },
        { id: "gumroad", label: "Gumroad", data: data("USD", 500) },
        { id: "shopify", label: "Shopify", data: data("GBP", 300) },
      ],
      "EUR",
      { USD: 1.25 },
    );
    expect(total.month30).toBe(1400);
    expect(total.sources.map((s) => s.inTotal)).toEqual([true, true, false]);
  });

  it("reads every page of Paddle sales, not just the first 100", async () => {
    const sale = (total: string) => ({ created_at: new Date().toISOString(), currency_code: "USD", details: { totals: { total, tax: "0", fee: "0" } } });
    const pages = [
      { data: [sale("1000")], meta: { pagination: { has_more: true, next: "https://api.paddle.com/transactions?after=txn_1" } } },
      { data: [sale("2500")], meta: { pagination: { has_more: false } } },
    ];
    vi.mocked(invoke).mockImplementation((async (cmd: string) =>
      cmd === "http_get" ? { status: 200, body: JSON.stringify(pages.shift()) } : false) as typeof invoke);

    const res = await fetchPaddle();

    expect(res.today).toBe(35);
    expect(vi.mocked(invoke)).toHaveBeenCalledWith("http_get", { req: expect.objectContaining({ url: "https://api.paddle.com/transactions?after=txn_1" }) });
    vi.mocked(invoke).mockImplementation((async () => false) as typeof invoke);
  });

  it("summarizes revenue over today, 7d, 30d and 14d sparkline", () => {
    const now = new Date("2026-11-30T14:00:00Z").getTime();
    const res = summarizeRevenue(
      [
        { createdMs: now - 3600_000, net: 100 },
        { createdMs: now - 2 * 86_400_000, net: 200 },
        { createdMs: now - 10 * 86_400_000, net: 150 },
      ],
      "usd",
      now,
      false,
    );
    expect(res.today).toBe(100);
    expect(res.week).toBe(300);
    expect(res.month30).toBe(450);
    expect(res.change).toBe(100);
    expect(res.daily).toHaveLength(14);
  });

  it("renders TotalRevenue, Polar, Dodo, and Shopify tiles and updates monthly goal", () => {
    render(<TotalRevenueTile data={SAMPLE_TOTAL_REVENUE} status="ready" preview />);
    expect(screen.getByText("99% of goal · 30 days")).toBeTruthy();

    render(<TotalRevenueCard data={SAMPLE_TOTAL_REVENUE} status="ready" />);
    const goalInput = screen.getByLabelText("Monthly revenue goal");
    fireEvent.change(goalInput, { target: { value: "20000" } });
    expect(useSettings.getState().finance.monthlyGoal).toBe(20000);

    render(<PolarTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<PolarChartTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<DodoTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<ShopifyTile data={SAMPLE_REVENUE} status="ready" preview />);
    expect(screen.getAllByText(/net revenue · 30 days/i).length).toBeGreaterThanOrEqual(3);
  });
});
