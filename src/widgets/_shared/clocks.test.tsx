import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { zonedParts } from "./worldTime";
import { WorldClocksCard } from "./WorldClocksCard";
import flipClock from "../flip-clock";
import worldClocks from "../world-clocks";
import analogClassic from "../analog-classic";
import analogClassicDark from "../analog-classic-dark";
import sevenDays from "../seven-days";
import worldClock from "../world-clock";
import worldTime from "../world-time";
import dateWidget from "../date";
import dayNumber from "../day-number";
import analogMinimal from "../analog-minimal";
import segmentClock from "../segment-clock";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

const WHEN = new Date(2026, 9, 14, 17, 43, 30).getTime();

beforeEach(() => {
  useSettings.setState({ ...defaults(), hour24: false });
});

it("computes zoned time parts and day/night accurately", () => {
  const utcNoon = Date.UTC(2026, 9, 14, 12, 0, 0);
  const london = zonedParts(utcNoon, "Europe/London", true);
  expect(london.hour).toBe(13);
  expect(london.isNight).toBe(false);

  const tokyo = zonedParts(utcNoon, "Asia/Tokyo", false);
  expect(tokyo.hour).toBe(21);
  expect(tokyo.isNight).toBe(true);
  expect(tokyo.suffix).toBe("PM");
});

it("renders flip clock in 12h and 24h modes", () => {
  const T = flipClock.Tile;
  const { rerender } = render(<T data={WHEN} status="ready" preview />);
  expect(screen.getByText("5")).toBeTruthy();
  expect(screen.getByText("43")).toBeTruthy();
  expect(screen.getByText("PM")).toBeTruthy();

  useSettings.setState({ hour24: true });
  rerender(<T data={WHEN} status="ready" preview />);
  expect(screen.getByText("17")).toBeTruthy();
  expect(screen.queryByText("PM")).toBeNull();
});

it("renders world-clocks with 3 dials and city codes", () => {
  const T = worldClocks.Tile;
  const { container } = render(<T data={WHEN} status="ready" preview />);
  expect(container.querySelectorAll(".world-clocks__dial")).toHaveLength(3);
  expect(screen.getByText("NYC")).toBeTruthy();
  expect(screen.getByText("LON")).toBeTruthy();
  expect(screen.getByText("TYO")).toBeTruthy();
});

it("renders all three analog clock variants as square tiles", () => {
  for (const w of [analogClassic, analogClassicDark, analogMinimal]) {
    expect(w.width).toBe(1);
    const T = w.Tile;
    const { container, unmount } = render(<T data={WHEN} status="ready" preview />);
    expect(container.querySelector("svg")).toBeTruthy();
    unmount();
  }
});

it("renders 7-days with 7 day columns, active today, and sample weather", () => {
  const T = sevenDays.Tile;
  const { container } = render(<T data={WHEN} status="ready" preview />);
  expect(container.querySelectorAll(".seven-days__day")).toHaveLength(7);
  expect(container.querySelector(".seven-days__day--today")?.textContent).toContain("14");
  expect(screen.getByText("36°")).toBeTruthy();
});

it("renders world-clock and world-time and cycles city via menu", () => {
  const T1 = worldClock.Tile;
  render(<T1 data={WHEN} status="ready" preview />);
  expect(screen.getByText("New York")).toBeTruthy();
  expect(screen.getByText("London")).toBeTruthy();
  expect(screen.getByText("Tokyo")).toBeTruthy();

  const T2 = worldTime.Tile;
  render(<T2 data={WHEN} status="ready" preview />);
  expect(screen.getAllByText("New York").length).toBeGreaterThanOrEqual(1);
  worldTime.menu?.({ refresh: () => {} })[0].onClick();
  expect(useSettings.getState().worldClocks.cities[0].label).toBe("London");
});

it("renders date, day-number, and segment-clock", () => {
  const Td = dateWidget.Tile;
  render(<Td data={WHEN} status="ready" preview />);
  expect(screen.getByText("Wednesday")).toBeTruthy();
  expect(screen.getByText("Oct 14")).toBeTruthy();

  const Tn = dayNumber.Tile;
  render(<Tn data={WHEN} status="ready" preview />);
  expect(screen.getByText("WED")).toBeTruthy();
  expect(screen.getByText("14")).toBeTruthy();

  const Ts = segmentClock.Tile;
  render(<Ts data={WHEN} status="ready" preview />);
  expect(screen.getByLabelText("5:43")).toBeTruthy();
});

it("WorldClocksCard updates configured world cities", () => {
  render(<WorldClocksCard data={WHEN} status="ready" />);
  const select = screen.getByRole("combobox", { name: "World city 1" });
  fireEvent.change(select, { target: { value: "Europe/Paris" } });
  expect(useSettings.getState().worldClocks.cities[0].code).toBe("PAR");
});
