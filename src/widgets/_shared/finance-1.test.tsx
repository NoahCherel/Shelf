import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { SAMPLE_REVENUE, SAMPLE_TOTAL_REVENUE, summarizeRevenue } from "../../providers/finance";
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
    expect(screen.getByText("99%")).toBeTruthy();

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
