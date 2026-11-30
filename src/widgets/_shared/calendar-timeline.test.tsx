import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { dueRenewals } from "../../core/subscriptions";
import { parseIcs, SAMPLE_EVENTS, useLocalEvents } from "../../providers/calendar";
import { collectUnifiedEntries } from "./unifiedCalendar";
import calendarWidget from "../calendar";
import dayTimelineWidget from "../day-timeline";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  useSettings.setState({ ...defaults() });
  useLocalEvents.setState({ events: [] });
});

it("parses iCal VEVENTs including folded lines and RRULE expansion", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:ev-1",
    "SUMMARY:Daily Stand",
    " up",
    "DTSTART:20261010T090000",
    "DTEND:20261010T091500",
    "RRULE:FREQ=DAILY;COUNT=3",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:ev-2",
    "SUMMARY:All Day",
    "DTSTART;VALUE=DATE:20261011",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const start = new Date(2026, 9, 1, 0, 0).getTime();
  const end = new Date(2026, 9, 31, 23, 59).getTime();
  const events = parseIcs(ics, start, end, "google");
  expect(events).toHaveLength(4);
  expect(events[0].title).toBe("Daily Standup");
  expect(events[3].allDay).toBe(true);
});

it("keeps an old weekly meeting, reads its time zone, and drops cancelled or moved occurrences", () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:standup",
    "SUMMARY:Standup",
    "DTSTART;TZID=America/New_York:20240108T090000",
    "DTEND;TZID=America/New_York:20240108T091500",
    "RRULE:FREQ=WEEKLY;BYDAY=MO",
    "EXDATE;TZID=America/New_York:20261109T090000",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:standup",
    "RECURRENCE-ID;TZID=America/New_York:20261116T090000",
    "SUMMARY:Standup (moved)",
    "DTSTART;TZID=America/New_York:20261117T100000",
    "DTEND;TZID=America/New_York:20261117T101500",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");

  const events = parseIcs(ics, Date.UTC(2026, 10, 1), Date.UTC(2026, 10, 30, 23, 59));
  const starts = events.map((e) => new Date(e.startMs).toISOString());
  // Started in 2024: the old loop gave up after 400 days and showed nothing.
  expect(starts).toContain("2026-11-02T14:00:00.000Z");
  expect(starts).not.toContain("2026-11-09T14:00:00.000Z");
  expect(starts).not.toContain("2026-11-16T14:00:00.000Z");
  expect(starts).toContain("2026-11-17T15:00:00.000Z");
  expect(starts).toContain("2026-11-23T14:00:00.000Z");
  expect(events.find((e) => e.startMs === Date.UTC(2026, 10, 17, 15))?.title).toBe("Standup (moved)");
});

it("detects due subscription renewals within 3 days", () => {
  const now = new Date(2026, 9, 10, 12, 0);
  const due = dueRenewals(
    [
      { id: "1", name: "Figma", amount: 15, currency: "USD", cycle: "monthly", nextRenewalDate: "2026-10-12" },
      { id: "2", name: "Later", amount: 10, currency: "USD", cycle: "monthly", nextRenewalDate: "2026-10-25" },
    ],
    now,
    3,
  );
  expect(due).toHaveLength(1);
  expect(due[0].name).toBe("Figma");
});

it("collects unified calendar entries across events, renewals, todos, and resets", () => {
  const map = collectUnifiedEntries({
    subscriptions: [{ id: "1", name: "Figma", amount: 15, currency: "USD", cycle: "monthly", nextRenewalDate: "2026-10-12" }],
    todos: [{ id: "t1", text: "Ship", done: false, dueDate: "2026-10-12", createdAt: 1 }],
  });
  expect(map.get("2026-10-12")).toHaveLength(2);
});

it("renders Calendar tile, CalendarCard quick-add, and Day Timeline", () => {
  render(<calendarWidget.Tile data={SAMPLE_EVENTS} status="ready" preview />);
  expect(screen.getByText("Design Review")).toBeTruthy();

  const Card = calendarWidget.Card!;
  render(<Card data={SAMPLE_EVENTS} status="ready" />);
  fireEvent.change(screen.getByLabelText("New event title"), { target: { value: "Lunch" } });
  fireEvent.click(screen.getByRole("button", { name: "Add" }));
  expect(useLocalEvents.getState().events).toHaveLength(1);

  render(<dayTimelineWidget.Tile data={SAMPLE_EVENTS} status="ready" preview />);
  expect(screen.getByText(/4h 28m · 4 rounds/)).toBeTruthy();
});
