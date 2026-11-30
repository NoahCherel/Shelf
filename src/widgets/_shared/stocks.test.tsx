import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { SAMPLE_STOCK, SAMPLE_WATCHLIST } from "../../providers/stocks";
import { StockChartTile } from "../stock-chart";
import { StockWatchlistCard, StockWatchlistTile } from "../stock-watchlist";
import { StockCard, StockTile } from "../stock";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Stocks 9.2 widgets", () => {
  beforeEach(() => {
    useSettings.setState({ ...defaults() });
  });

  it("renders Stock, Stock Chart, and Stock Watchlist tiles and updates settings", () => {
    render(<StockTile data={SAMPLE_STOCK} status="ready" preview />);
    render(<StockChartTile data={SAMPLE_STOCK} status="ready" preview />);
    render(<StockWatchlistTile data={SAMPLE_WATCHLIST} status="ready" preview />);
    expect(screen.getAllByText("AAPL").length).toBeGreaterThanOrEqual(3);
    expect(screen.getByText("NVDA")).toBeTruthy();

    render(<StockCard data={SAMPLE_STOCK} status="ready" />);
    fireEvent.change(screen.getByLabelText("Stock ticker"), { target: { value: "TSLA" } });
    fireEvent.click(screen.getByRole("button", { name: "Set" }));
    expect(useSettings.getState().stocks.symbol).toBe("TSLA");

    render(<StockWatchlistCard data={SAMPLE_WATCHLIST} status="ready" />);
    fireEvent.change(screen.getByLabelText("Watchlist tickers"), { target: { value: "AAPL, GOOGL, AMZN" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(useSettings.getState().stocks.watchlist).toEqual(["AAPL", "GOOGL", "AMZN"]);
  });
});
