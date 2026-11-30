import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import trayWidget from "../tray";
import themeToggle from "../theme-toggle";
import minimalTheme from "../minimal-theme";
import monthProgressWidget, { monthProgress } from "../month-progress";
import dayProgressWidget, { dayProgress } from "../day-progress";
import yearProgressWidget, { yearProgress } from "../year-progress";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
});

it("computes month, day, and year progress accurately", () => {
  const d = new Date(2026, 9, 16, 12, 0); // Oct 16 (31 days), noon (50%)
  expect(monthProgress(d)).toMatchObject({ daysInMonth: 31, dayOfMonth: 16, percent: 52 });
  expect(dayProgress(d)).toMatchObject({ percent: 50, filled: 6, total: 12 });
  expect(yearProgress(new Date(2026, 0, 1, 12, 0))).toMatchObject({ year: 2026, dayOfYear: 1, totalDays: 365 });
});

it("renders progress dot tiles with filled dots", () => {
  const { container: mc } = render(<monthProgressWidget.Tile data={new Date(2026, 9, 16, 12, 0).getTime()} status="ready" />);
  expect(mc.querySelectorAll(".prog-tile__dot--on")).toHaveLength(16);
  expect(screen.getByText("52%")).toBeTruthy();

  const { container: dc } = render(<dayProgressWidget.Tile data={new Date(2026, 9, 16, 12, 0).getTime()} status="ready" />);
  expect(dc.querySelectorAll(".prog-tile__dot--on")).toHaveLength(6);

  const { container: yc } = render(<yearProgressWidget.Tile data={new Date(2026, 6, 2, 12, 0).getTime()} status="ready" />);
  expect(yc.querySelectorAll(".prog-tile__dot").length).toBe(36);
});

it("Tray tile opens Windows tray grid", () => {
  const { container } = render(<trayWidget.Tile data={null} status="ready" />);
  fireEvent.click(container.firstElementChild!);
  expect(invoke).toHaveBeenCalledWith("tray_toggle", expect.objectContaining({ tileX: expect.any(Number), tileWidth: expect.any(Number) }));
});

it("Theme Toggle and Minimal Theme invoke windows_theme_set", () => {
  render(<themeToggle.Tile data={true} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "Light theme" }));
  expect(invoke).toHaveBeenCalledWith("windows_theme_set", { dark: false });

  const { container } = render(<minimalTheme.Tile data={false} status="ready" />);
  fireEvent.click(container.firstElementChild!);
  expect(invoke).toHaveBeenCalledWith("windows_theme_set", { dark: true });
});
