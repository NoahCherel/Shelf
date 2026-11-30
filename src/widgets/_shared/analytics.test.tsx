import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { pctDelta, SAMPLE_DATAFAST, SAMPLE_DUB, SAMPLE_GSC, SAMPLE_PLAUSIBLE } from "../../providers/analytics";
import { DatafastTile } from "../datafast-chart";
import { DubTile } from "../dub";
import { GscTile } from "../google-search-console";
import { PlausibleTile } from "../plausible";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Analytics 7.1 widgets", () => {
  it("computes percentage delta safely", () => {
    expect(pctDelta(120, 100)).toBe(20);
    expect(pctDelta(10, 0)).toBeNull();
  });

  it("renders DataFast, Plausible, Dub, and Google Search Console tiles", () => {
    render(<DatafastTile data={SAMPLE_DATAFAST} status="ready" preview />);
    render(<PlausibleTile data={SAMPLE_PLAUSIBLE} status="ready" preview />);
    render(<DubTile data={SAMPLE_DUB} status="ready" preview />);
    render(<GscTile data={SAMPLE_GSC} status="ready" preview />);
    expect(screen.getByText(/4.?820/)).toBeTruthy();
    expect(screen.getByText(/3.?190/)).toBeTruthy();
    expect(screen.getByText(/1.?640/)).toBeTruthy();
    expect(screen.getByText(/2.?480/)).toBeTruthy();
  });
});
