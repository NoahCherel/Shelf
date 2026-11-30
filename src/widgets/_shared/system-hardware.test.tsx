import { beforeEach, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { defaults, useSettings } from "../../core/settings";
import { invoke } from "../../core/tauri";
import { formatBytesPerSec, formatTemp } from "../../providers/hardware";
import languageWidget from "../language";
import temperatureWidget from "../temperature";
import cpuWidget from "../cpu";
import ramWidget from "../ram";
import networkWidget from "../network";
import microphoneWidget from "../microphone";
import systemStatsWidget from "../system-stats";

vi.mock("../../core/tauri", () => ({ invoke: vi.fn(async () => null), listen: vi.fn(async () => () => {}), emit: vi.fn(async () => {}) }));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
  useSettings.setState({ ...defaults(), tempUnit: "C" });
});

it("formats bytes per second and temperatures in C and F", () => {
  expect(formatBytesPerSec(512)).toBe("512 B/s");
  expect(formatBytesPerSec(2560)).toBe("2.5 KB/s");
  expect(formatBytesPerSec(12_582_912)).toBe("12 MB/s");
  expect(formatTemp(20, "C")).toBe("20°");
  expect(formatTemp(20, "F")).toBe("68°");
});

it("renders Language tile and switches layout on click", () => {
  const { container } = render(
    <languageWidget.Tile
      data={[
        { hkl: "0x04090409", code: "ENG", name: "English", active: false },
        { hkl: "0x040C040C", code: "FRA", name: "French", active: true },
      ]}
      status="ready"
    />,
  );
  expect(screen.getByText("FRA")).toBeTruthy();
  fireEvent.click(container.firstElementChild!);
  expect(invoke).toHaveBeenCalledWith("language_switch", { hkl: null });
});

it("renders Temperature tile and card with C/F toggle", () => {
  const sample = temperatureWidget.sample!;
  render(<temperatureWidget.Tile data={sample} status="ready" preview />);
  expect(screen.getByText("58°")).toBeTruthy();
  expect(screen.getByText("CPU Package")).toBeTruthy();

  const Card = temperatureWidget.Card!;
  render(<Card data={sample} status="ready" />);
  fireEvent.click(screen.getByRole("button", { name: "°C → °F" }));
  expect(useSettings.getState().tempUnit).toBe("F");
});

it("renders CPU, RAM, System Stats card, Network, and Microphone", () => {
  render(<cpuWidget.Tile data={{ cpu: 33, memory: 60, battery: null }} status="ready" />);
  expect(screen.getByText("33%")).toBeTruthy();

  render(<ramWidget.Tile data={{ cpu: 33, memory: 60, battery: null }} status="ready" />);
  expect(screen.getByText("60%")).toBeTruthy();

  const SysCard = systemStatsWidget.Card!;
  render(<SysCard data={{ cpu: 33, memory: 60, battery: { percent: 80, charging: true } }} status="ready" />);
  expect(screen.getByText("80% (Charging)")).toBeTruthy();

  render(<networkWidget.Tile data={networkWidget.sample!} status="ready" preview />);
  expect(screen.getByText("12 MB/s")).toBeTruthy();

  const { container } = render(<microphoneWidget.Tile data={{ available: true, muted: false, device: "Mic" }} status="ready" />);
  fireEvent.click(container.firstElementChild!);
  expect(invoke).toHaveBeenCalledWith("mic_set_mute", { muted: true });
});
