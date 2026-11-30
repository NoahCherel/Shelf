import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  formatCompactCount,
  SAMPLE_INSTAGRAM,
  SAMPLE_TIKTOK,
  SAMPLE_X,
  SAMPLE_YOUTUBE,
} from "../../providers/social";
import { InstagramTile } from "../instagram";
import { TikTokTile } from "../tiktok";
import { XProfileTile } from "../x-profile";
import { YouTubeTile } from "../youtube";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => false),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Social 9.1 widgets", () => {
  it("formats compact follower counts", () => {
    expect(formatCompactCount(14_200)).toBe("14.2K");
    expect(formatCompactCount(2_000_000)).toBe("2M");
  });

  it("renders X, TikTok, YouTube, and Instagram tiles", () => {
    render(<XProfileTile data={SAMPLE_X} status="ready" preview />);
    render(<TikTokTile data={SAMPLE_TIKTOK} status="ready" preview />);
    render(<YouTubeTile data={SAMPLE_YOUTUBE} status="ready" preview />);
    render(<InstagramTile data={SAMPLE_INSTAGRAM} status="ready" preview />);
    expect(screen.getByText("14.2K")).toBeTruthy();
    expect(screen.getByText("28.4K")).toBeTruthy();
    expect(screen.getByText("42.5K")).toBeTruthy();
    expect(screen.getByText("19.6K")).toBeTruthy();
  });
});
