import { invoke } from "../../core/tauri";
import { showToast } from "../../core/toast";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import "./screenshot-capture.css";

async function capture(mode: "window" | "region" | "screen") {
  const path = await invoke<string>("screenshot_capture", { mode }).catch(() => "");
  if (path) {
    showToast({
      id: `screenshot-${Date.now()}`,
      title: "Screenshot saved",
      body: path.split("\\").pop() ?? path,
      sound: false,
    });
  }
}

export function ScreenshotCaptureTile({ preview }: TileProps<null>) {
  return (
    <Tile width={2.29} className="sc-tile">
      <button
        type="button"
        className="sc-tile__btn sc-tile__btn--window"
        title="Capture window"
        aria-label="Capture window"
        onClick={(e) => {
          e.stopPropagation();
          if (!preview) void capture("window");
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="4" y="5" width="16" height="14" rx="2.5" />
          <path d="M4 9h16" />
        </svg>
      </button>

      <button
        type="button"
        className="sc-tile__btn sc-tile__btn--region"
        title="Capture region"
        aria-label="Capture region"
        onClick={(e) => {
          e.stopPropagation();
          if (!preview) void capture("region");
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 3v13a2 2 0 0 0 2 2h13" />
          <path d="M3 6h13a2 2 0 0 1 2 2v13" />
        </svg>
      </button>

      <button
        type="button"
        className="sc-tile__btn sc-tile__btn--screen"
        title="Capture full screen"
        aria-label="Capture full screen"
        onClick={(e) => {
          e.stopPropagation();
          if (!preview) void capture("screen");
        }}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="18" height="13" rx="2" />
          <path d="M8 20h8M12 17v3" />
        </svg>
      </button>
    </Tile>
  );
}

export default defineWidget<null>({
  id: "screenshot-capture",
  name: "Screenshot Capture",
  description: "Capture the active window, a screen region, or the full screen.",
  category: "apps-files",
  width: 2.29,
  isNew: true,
  sample: null,
  Tile: ScreenshotCaptureTile,
});
