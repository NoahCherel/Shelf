import { useState } from "react";
import type { Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./recent-screenshots.css";

export interface ScreenshotEntry {
  name: string;
  path: string;
  modifiedMs: number;
  dataUrl: string;
}

const SAMPLE_SCREENSHOTS: ScreenshotEntry[] = [
  {
    name: "Shelf-1.png",
    path: "C:\\Users\\demo\\Pictures\\Screenshots\\Shelf-1.png",
    modifiedMs: Date.now() - 60_000,
    dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='50'%3E%3Crect width='80' height='50' fill='%231d3557'/%3E%3Ccircle cx='24' cy='24' r='10' fill='%23457b9d'/%3E%3C/svg%3E",
  },
  {
    name: "Shelf-2.png",
    path: "C:\\Users\\demo\\Pictures\\Screenshots\\Shelf-2.png",
    modifiedMs: Date.now() - 180_000,
    dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='50'%3E%3Crect width='80' height='50' fill='%232a9d8f'/%3E%3Crect x='18' y='15' width='44' height='20' rx='4' fill='%23e9c46a'/%3E%3C/svg%3E",
  },
  {
    name: "Shelf-3.png",
    path: "C:\\Users\\demo\\Pictures\\Screenshots\\Shelf-3.png",
    modifiedMs: Date.now() - 360_000,
    dataUrl: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='80' height='50'%3E%3Crect width='80' height='50' fill='%236d597a'/%3E%3Crect x='14' y='12' width='52' height='26' rx='6' fill='%23b56576'/%3E%3C/svg%3E",
  },
];

const screenshotsProvider: Provider<ScreenshotEntry[]> = {
  id: "recent-screenshots",
  intervalMs: 15_000,
  fetch: async () => invoke<ScreenshotEntry[]>("screenshots_recent", { limit: 6 }),
};

export function RecentScreenshotsTile({ data, preview }: TileProps<ScreenshotEntry[]>) {
  const list = (data ?? (preview ? SAMPLE_SCREENSHOTS : [])).slice(0, 3);

  return (
    <Tile width={3.08} className="rs-tile">
      {[0, 1, 2].map((i) => {
        const shot = list[i];
        return (
          <button
            key={shot?.path ?? i}
            type="button"
            className="rs-tile__thumb"
            title={shot?.name ?? "No screenshot"}
            onClick={(e) => {
              if (!shot || preview) return;
              e.stopPropagation();
              void invoke("open_local_path", { path: shot.path }).catch(() => {});
            }}
          >
            {shot ? <img src={shot.dataUrl} alt={shot.name} /> : <span className="rs-tile__placeholder">—</span>}
          </button>
        );
      })}
    </Tile>
  );
}

export function RecentScreenshotsCard({ data }: TileProps<ScreenshotEntry[]>) {
  const list = data ?? SAMPLE_SCREENSHOTS;
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [ocrText, setOcrText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const selected = list[selectedIdx] ?? list[0];

  const runOcr = async () => {
    if (!selected) return;
    setBusy(true);
    setOcrText(null);
    try {
      const text = await invoke<string>("screenshot_ocr", { path: selected.path });
      setOcrText(text || "No text detected in this screenshot.");
    } catch (e) {
      setOcrText(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Recent Screenshots">
      <div className="rs-card">
        {list.length === 0 ? (
          <div className="rs-tile__placeholder" style={{ textAlign: "center", padding: "14px 0" }}>
            No screenshots found in Pictures\Screenshots.
          </div>
        ) : (
          <>
            <div className="rs-card__strip">
              {list.slice(0, 6).map((shot, idx) => (
                <button
                  key={shot.path}
                  type="button"
                  className={`rs-card__pick ${idx === selectedIdx ? "rs-card__pick--on" : ""}`}
                  onClick={() => {
                    setSelectedIdx(idx);
                    setOcrText(null);
                  }}
                >
                  <img src={shot.dataUrl} alt={shot.name} />
                </button>
              ))}
            </div>
            {selected && (
              <div className="rs-card__actions">
                <button
                  type="button"
                  className="rs-card__btn"
                  onClick={() => void invoke("open_local_path", { path: selected.path }).catch(() => {})}
                >
                  Open
                </button>
                <button
                  type="button"
                  className="rs-card__btn rs-card__btn--primary"
                  disabled={busy}
                  onClick={() => void runOcr()}
                >
                  {busy ? "Reading…" : "Extract text (OCR)"}
                </button>
              </div>
            )}
            {ocrText != null && <div className="rs-card__ocr">{ocrText}</div>}
          </>
        )}
      </div>
    </Card>
  );
}

export default defineWidget<ScreenshotEntry[]>({
  id: "recent-screenshots",
  name: "Recent Screenshots",
  description: "Shows your 3 latest screenshots and extracts text with Windows OCR.",
  category: "apps-files",
  width: 3.08,
  cardWidth: 330,
  isNew: true,
  sample: SAMPLE_SCREENSHOTS,
  Tile: RecentScreenshotsTile,
  Card: RecentScreenshotsCard,
  provider: screenshotsProvider,
});
