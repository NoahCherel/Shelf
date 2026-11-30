import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { invoke } from "../../core/tauri";
import { RecentScreenshotsCard, RecentScreenshotsTile } from "../recent-screenshots";
import { ScreenshotCaptureTile } from "../screenshot-capture";

vi.mock("../../core/tauri", () => ({
  invoke: vi.fn(async () => "OCR hello"),
  listen: vi.fn(async () => () => {}),
  emit: vi.fn(async () => {}),
}));

describe("Apps & Files 5.3 Screenshots", () => {
  it("triggers window, region, and screen capture modes", () => {
    render(<ScreenshotCaptureTile data={null} status="ready" />);
    fireEvent.click(screen.getByLabelText("Capture window"));
    expect(invoke).toHaveBeenCalledWith("screenshot_capture", { mode: "window" });
    fireEvent.click(screen.getByLabelText("Capture region"));
    expect(invoke).toHaveBeenCalledWith("screenshot_capture", { mode: "region" });
    fireEvent.click(screen.getByLabelText("Capture full screen"));
    expect(invoke).toHaveBeenCalledWith("screenshot_capture", { mode: "screen" });
  });

  it("renders recent screenshots and runs OCR", async () => {
    const sample = [
      { name: "s1.png", path: "C:\\Shots\\s1.png", modifiedMs: 1, dataUrl: "data:image/png;base64,AA==" },
    ];
    render(<RecentScreenshotsTile data={sample} status="ready" />);
    expect(screen.getByAltText("s1.png")).toBeTruthy();

    render(<RecentScreenshotsCard data={sample} status="ready" />);
    fireEvent.click(screen.getByRole("button", { name: "Extract text (OCR)" }));
    expect(invoke).toHaveBeenCalledWith("screenshot_ocr", { path: "C:\\Shots\\s1.png" });
  });
});
