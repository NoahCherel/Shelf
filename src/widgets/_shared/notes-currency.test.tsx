import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { useNotes } from "../../core/notes";
import { defaults, useSettings } from "../../core/settings";
import { SAMPLE_RATES, searchCurrencies } from "../../providers/currency";
import notesWidget from "../notes";
import currencyWidget from "../currency";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  useSettings.setState({ ...defaults(), currency: { from: "USD", to: "EUR", amount: 100 } });
  useNotes.setState({
    notes: [{ id: "1", title: "Quick Note", body: "Hello", updatedAt: 1 }],
    activeId: "1",
  });
});

it("creates, updates, and deletes notes", () => {
  render(<notesWidget.Tile data={null} status="ready" />);
  expect(screen.getByText("Quick Note")).toBeTruthy();

  const Card = notesWidget.Card!;
  render(<Card data={null} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "+ New" }));
  expect(useNotes.getState().notes).toHaveLength(2);

  fireEvent.change(screen.getByLabelText("Note title"), { target: { value: "Ideas" } });
  expect(useNotes.getState().notes[0].title).toBe("Ideas");

  fireEvent.click(screen.getByRole("button", { name: "Delete note" }));
  expect(useNotes.getState().notes).toHaveLength(1);
});

it("searches currencies with typo tolerance and swaps pairs", () => {
  expect(searchCurrencies("uzbek")[0].code).toBe("UZS");
  expect(searchCurrencies("swis").some((c) => c.code === "CHF")).toBe(true);

  render(<currencyWidget.Tile data={SAMPLE_RATES} status="ready" />);
  expect(screen.getByText("92.00 EUR")).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Swap currencies" }));
  expect(useSettings.getState().currency).toEqual({ from: "EUR", to: "USD", amount: 100 });
});
