import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { SAMPLE_LEETCODE, SAMPLE_METRIC, SAMPLE_WALLPAPER } from "../../providers/online";
import { LeetCodeCard, LeetCodeTile } from "../leetcode-stats";
import { MetricCard, MetricTile } from "../metric";
import { WallpaperGalleryCard, WallpaperGalleryTile } from "../wallpaper-gallery";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Online & Mail 8.1 widgets", () => {
  beforeEach(() => {
    useSettings.setState({ ...defaults() });
  });

  it("renders Metric tile and switches symbol preset", () => {
    render(<MetricTile data={SAMPLE_METRIC} status="ready" preview />);
    expect(screen.getByText("BTC / USD")).toBeTruthy();

    render(<MetricCard data={SAMPLE_METRIC} status="ready" />);
    fireEvent.click(screen.getByRole("button", { name: "ETH" }));
    expect(useSettings.getState().metric.symbol).toBe("ETH");
  });

  it("renders Wallpaper Gallery tile and switches tabs", () => {
    render(<WallpaperGalleryTile data={SAMPLE_WALLPAPER} status="ready" preview />);
    expect(screen.getByAltText("Current wallpaper")).toBeTruthy();

    render(<WallpaperGalleryCard />);
    fireEvent.click(screen.getByRole("button", { name: "Windows" }));
    expect(screen.getByAltText("Windows Bloom Blue")).toBeTruthy();
  });

  it("renders LeetCode tile and saves username", () => {
    render(<LeetCodeTile data={SAMPLE_LEETCODE} status="ready" preview />);
    expect(screen.getByText("342 solved")).toBeTruthy();

    render(<LeetCodeCard data={SAMPLE_LEETCODE} status="ready" />);
    fireEvent.change(screen.getByLabelText("LeetCode username"), { target: { value: "alice" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(useSettings.getState().leetcode.username).toBe("alice");
  });
});
