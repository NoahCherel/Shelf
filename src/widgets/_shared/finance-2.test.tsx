import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { SAMPLE_REVENUE } from "../../providers/finance";
import { GumroadChartTile } from "../gumroad-chart";
import { GumroadTile } from "../gumroad";
import { LemonSqueezyChartTile } from "../lemon-squeezy-chart";
import { LemonSqueezyTile } from "../lemon-squeezy";
import { PaddleChartTile } from "../paddle-chart";
import { PaddleTile } from "../paddle";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Finance 6.2 widgets", () => {
  it("renders Lemon Squeezy, Paddle, and Gumroad tiles and chart variants", () => {
    render(<LemonSqueezyTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<LemonSqueezyChartTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<PaddleTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<PaddleChartTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<GumroadTile data={SAMPLE_REVENUE} status="ready" preview />);
    render(<GumroadChartTile data={SAMPLE_REVENUE} status="ready" preview />);
    expect(screen.getAllByText(/Net revenue/i).length).toBeGreaterThanOrEqual(6);
  });
});
