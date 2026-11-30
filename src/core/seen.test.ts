import { beforeEach, vi } from "vitest";
import { sanitizeSeen, useSeen } from "./seen";
import { invoke } from "./tauri";

vi.mock("./tauri", () => ({
  invoke: vi.fn(async () => null),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

beforeEach(() => {
  vi.mocked(invoke).mockClear();
  useSeen.setState({ widgets: [], settings: [], loaded: false });
});

it("sanitizes corrupted seen payloads safely", () => {
  expect(sanitizeSeen(null)).toEqual({ widgets: [], settings: [] });
  expect(sanitizeSeen({ widgets: ["a", 1, "a"], settings: "bad" })).toEqual({ widgets: ["a"], settings: [] });
});

it("marks widgets and settings once and persists to store", () => {
  useSeen.getState().markWidget("flip-clock");
  useSeen.getState().markWidget("flip-clock");
  expect(useSeen.getState().widgets).toEqual(["flip-clock"]);
  expect(invoke).toHaveBeenCalledTimes(1);

  useSeen.getState().markSettings(["accent", "display"]);
  useSeen.getState().markSetting("accent");
  expect(useSeen.getState().settings).toEqual(["accent", "display"]);
  expect(invoke).toHaveBeenCalledTimes(2);
});
