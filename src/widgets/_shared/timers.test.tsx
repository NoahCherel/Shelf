import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { invoke } from "../../core/tauri";
import { defaultTimers, formatCountdown, formatStopwatch, useTimers } from "../../core/timers";
import pomodoroWidget from "../pomodoro";
import timerWidget from "../timer";
import stopwatchWidget from "../stopwatch";
import { windowLabel } from "../../core/windowLabel";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));
vi.mock("../../core/windowLabel", () => ({ windowLabel: vi.fn(() => "dock") }));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
  vi.mocked(windowLabel).mockReturnValue("dock");
  useSettings.setState({ ...defaults(), alertTone: "ding" });
  useTimers.setState({ ...defaultTimers() });
});

it("formats countdown and stopwatch timestamps", () => {
  expect(formatCountdown(90_000)).toBe("01:30");
  expect(formatCountdown(3_661_000)).toBe("1:01:01");
  expect(formatStopwatch(42_350)).toBe("00:42.3");
});

it("plays alert tone and shows toast when Pomodoro or Timer finishes", () => {
  const now = 1_000_000;
  useTimers.setState({
    ...defaultTimers(),
    pomodoro: { ...defaultTimers().pomodoro, running: true, endsAt: now - 10, startedAt: now - 1000 },
    timer: { ...defaultTimers().timer, running: true, endsAt: now - 10 },
  });

  useTimers.getState().tick(now);

  expect(useTimers.getState().pomodoro.running).toBe(false);
  expect(useTimers.getState().pomodoro.phase).toBe("shortBreak");
  expect(useTimers.getState().pomodoro.completedToday.count).toBe(1);
  expect(useTimers.getState().timer.running).toBe(false);
  expect(invoke).toHaveBeenCalledWith("play_tone", { name: "ding" });
  expect(invoke).toHaveBeenCalledWith("toast_show", expect.objectContaining({ toast: expect.objectContaining({ id: "pomodoro-done" }) }));
  expect(invoke).toHaveBeenCalledWith("toast_show", expect.objectContaining({ toast: expect.objectContaining({ id: "timer-done" }) }));
});

it("rings only from the main dock, so an open card doesn't ring a second time", () => {
  vi.mocked(windowLabel).mockReturnValue("card");
  const now = 1_000_000;
  useTimers.setState({ ...defaultTimers(), timer: { ...defaultTimers().timer, running: true, endsAt: now - 10 } });

  useTimers.getState().tick(now);

  expect(useTimers.getState().timer.running).toBe(true);
  expect(invoke).not.toHaveBeenCalledWith("play_tone", expect.anything());
});

it("renders Pomodoro, Timer, and Stopwatch tiles and records laps", () => {
  render(<pomodoroWidget.Tile data={null} status="ready" preview />);
  expect(screen.getByText("Focus")).toBeTruthy();

  render(<timerWidget.Tile data={null} status="ready" preview />);
  expect(screen.getByText("Timer")).toBeTruthy();

  render(<stopwatchWidget.Tile data={null} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "Lap" }));
  expect(useTimers.getState().stopwatch.laps).toHaveLength(1);
});
