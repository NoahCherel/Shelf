import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { formatDuration, formatMinutesOfDay, SAMPLE_SCREENTIME } from "../../providers/screentime";
import { ScreenTimeCard, ScreenTimeTile } from "./index";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => null),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Screen Time widget", () => {
  beforeEach(() => {
    useSettings.setState({ ...defaults() });
  });

  it("formats durations and minutes of day", () => {
    expect(formatDuration(16080)).toBe("4h 28m");
    expect(formatDuration(180)).toBe("3m");
    expect(formatDuration(10)).toBe("<1m");
    expect(formatMinutesOfDay(8 * 60 + 42)).toBe("08:42");
    expect(formatMinutesOfDay(null)).toBe("—");
  });

  it("renders Screen Time tile and switches to pinned app", () => {
    const { rerender } = render(<ScreenTimeTile data={SAMPLE_SCREENTIME} status="ready" preview />);
    expect(screen.getByText("Screen Time")).toBeTruthy();
    expect(screen.getByText("4h 28m")).toBeTruthy();

    useSettings.setState({
      ...defaults(),
      screenTime: { ...defaults().screenTime, pinnedApp: "VS Code" },
    });
    rerender(<ScreenTimeTile data={SAMPLE_SCREENTIME} status="ready" preview />);
    expect(screen.getByText("VS Code")).toBeTruthy();
    expect(screen.getByText("2h 10m")).toBeTruthy();
  });

  it("switches Day/Week and Apps/Websites tabs and pins an app from card", () => {
    render(<ScreenTimeCard data={SAMPLE_SCREENTIME} status="ready" close={() => {}} />);
    expect(screen.getByText("VS Code")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Week" }));
    expect(screen.getByText("7 days tracked")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Websites" }));
    expect(screen.getByText("GitHub")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Apps" }));
    const pinButtons = screen.getAllByRole("button", { name: "Pin" });
    fireEvent.click(pinButtons[0]);
    expect(useSettings.getState().screenTime.pinnedApp).toBe("VS Code");
  });
});
