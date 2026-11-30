import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { formatMediaTime, mediaProgress, SAMPLE_MEDIA } from "../../providers/media";
import { MediaCard } from "./MediaCard";
import nowPlaying from "../now-playing";
import nowPlayingCompact from "../now-playing-compact";
import nowPlayingMini from "../now-playing-mini";
import nowPlayingBar from "../now-playing-bar";
import audioOutput from "../audio-output";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
});

it("computes progress and formats media timestamps", () => {
  expect(mediaProgress(SAMPLE_MEDIA)).toBeCloseTo(94 / 243, 3);
  expect(mediaProgress(null)).toBe(0);
  expect(formatMediaTime(94_000)).toBe("1:34");
  expect(formatMediaTime(5_000)).toBe("0:05");
});

it("renders all 4 Now Playing variants and triggers transport commands", () => {
  for (const w of [nowPlaying, nowPlayingCompact, nowPlayingMini, nowPlayingBar]) {
    const T = w.Tile;
    const { container, unmount } = render(<T data={SAMPLE_MEDIA} status="ready" preview />);
    expect(container.firstChild).toBeTruthy();
    unmount();
  }

  render(<nowPlaying.Tile data={SAMPLE_MEDIA} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "Pause" }));
  expect(invoke).toHaveBeenCalledWith("media_command", { action: "toggle" });
  fireEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(invoke).toHaveBeenCalledWith("media_command", { action: "next" });
});

it("renders MediaCard with track details and empty state", () => {
  const { rerender } = render(<MediaCard data={SAMPLE_MEDIA} status="ready" />);
  expect(screen.getByText("Midnight City")).toBeTruthy();
  expect(screen.getByText("M83")).toBeTruthy();

  rerender(<MediaCard data={null} status="ready" />);
  expect(screen.getByText("Nothing playing right now.")).toBeTruthy();
});

it("renders Audio Output tile and toggles mute", () => {
  const T = audioOutput.Tile;
  render(
    <T
      data={{ volume: 64, muted: false, device: "Headphones", devices: [{ id: "1", name: "Headphones", active: true }], apps: [] }}
      status="ready"
    />,
  );
  expect(screen.getByText("Headphones")).toBeTruthy();
  expect(screen.getByText("64%")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Mute" }));
  expect(invoke).toHaveBeenCalledWith("audio_set_mute", { muted: true });
});
