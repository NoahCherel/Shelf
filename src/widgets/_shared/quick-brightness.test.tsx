import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { BluetoothCard } from "../../panels/bluetooth/BluetoothCard";
import { bluetoothProvider } from "../../providers/bluetooth";
import quickToggles from "../quick-toggles";
import brightnessWidget from "../brightness";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
});

it("renders Quick Toggles tile and toggles Wi-Fi and Keep Awake", () => {
  render(<quickToggles.Tile data={quickToggles.sample!} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "Wi-Fi" }));
  expect(invoke).toHaveBeenCalledWith("radio_set", { kind: "wifi", on: false });

  fireEvent.click(screen.getByRole("button", { name: "Keep awake" }));
  expect(invoke).toHaveBeenCalledWith("toggle_set", { kind: "keep_awake", on: true });
});

it("renders Brightness tile and BrightnessCard display modes", () => {
  render(<brightnessWidget.Tile data={brightnessWidget.sample!} status="ready" preview />);
  expect(screen.getByText("72%")).toBeTruthy();

  const Card = brightnessWidget.Card!;
  render(<Card data={brightnessWidget.sample!} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "Extend" }));
  expect(invoke).toHaveBeenCalledWith("display_mode_set", { mode: "extend" });
});

it("BluetoothCard displays battery percentage when reported", async () => {
  vi.mocked(invoke).mockImplementation(async (cmd) => {
    if (cmd === "radios_state") return [{ kind: "bluetooth", on: true }];
    if (cmd === "bluetooth_devices") return [{ id: "1", name: "AirPods Pro", connected: true, battery: 82 }];
    return null;
  });
  await bluetoothProvider.fetch(null as never);
  render(<BluetoothCard />);
  await screen.findByText("AirPods Pro");
  expect(screen.getByText("82%")).toBeTruthy();
});
