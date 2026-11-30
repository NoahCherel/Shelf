import { useEffect, useRef } from "react";
import type { Provider } from "../../core/provider";
import { invoke, listen } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { formatBytes } from "../downloads";
import "./recycle-bin.css";

export interface RecycleItem {
  name: string;
  originalPath: string;
  sizeBytes: number;
  deletedMs: number;
}

export interface RecycleStatus {
  count: number;
  sizeBytes: number;
  items: RecycleItem[];
}

export const SAMPLE_RECYCLE: RecycleStatus = {
  count: 4,
  sizeBytes: 12_840_000,
  items: [
    { name: "draft-v1.pdf", originalPath: "C:\\Users\\demo\\draft-v1.pdf", sizeBytes: 4_200_000, deletedMs: Date.now() - 3600_000 },
    { name: "old-export.zip", originalPath: "C:\\Users\\demo\\old-export.zip", sizeBytes: 8_640_000, deletedMs: Date.now() - 7200_000 },
  ],
};

export const recycleProvider: Provider<RecycleStatus> = {
  id: "recycle-bin",
  intervalMs: 10_000,
  fetch: async () => invoke<RecycleStatus>("recycle_info"),
};

export function useRecycleDrop(ref: React.RefObject<HTMLDivElement | null>, preview?: boolean, refresh?: () => void) {
  useEffect(() => {
    if (preview) return;
    let alive = true;
    const unlistenDrag = listen<{ x: number; y: number } | null>("os-drag", (payload) => {
      if (!alive || !ref.current) return;
      if (!payload) {
        void invoke("recycle_drag_hover", { over: false }).catch(() => {});
        return;
      }
      const rect = ref.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const lx = payload.x / dpr;
      const ly = payload.y / dpr;
      const hit =
        (lx >= rect.left && lx <= rect.right && ly >= rect.top && ly <= rect.bottom) ||
        (payload.x >= rect.left && payload.x <= rect.right && payload.y >= rect.top && payload.y <= rect.bottom);
      void invoke("recycle_drag_hover", { over: hit }).catch(() => {});
    });
    const unlistenChanged = listen("recycle-changed", () => {
      if (alive) refresh?.();
    });
    return () => {
      alive = false;
      void unlistenDrag.then((fn) => fn());
      void unlistenChanged.then((fn) => fn());
    };
  }, [ref, preview, refresh]);
}

export function RecycleBinTile({ data, preview, refresh }: TileProps<RecycleStatus>) {
  const wrapRef = useRef<HTMLDivElement>(null);
  useRecycleDrop(wrapRef, preview, refresh);
  const status = data ?? (preview ? SAMPLE_RECYCLE : { count: 0, sizeBytes: 0, items: [] });
  const full = status.count > 0;

  return (
    <div ref={wrapRef} data-recycle-drop="true">
      <Tile width={1} className={`rb-tile ${full ? "rb-tile--full" : ""}`}>
        <svg className="rb-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16" />
          <path d="M9 4h6" />
          <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
          <path d="M10 11v6M14 11v6" />
        </svg>
        {full && <span className="rb-tile__badge">{status.count > 99 ? "99+" : status.count}</span>}
      </Tile>
    </div>
  );
}

export function RecycleCard({ data, refresh }: TileProps<RecycleStatus>) {
  const status = data ?? SAMPLE_RECYCLE;

  return (
    <Card title="Recycle Bin">
      <div className="rb-card">
        <div className="rb-card__head">
          <span className="rb-card__stats">
            {status.count} {status.count === 1 ? "item" : "items"} · {formatBytes(status.sizeBytes)}
          </span>
          <div className="rb-card__actions">
            <button
              type="button"
              className="rb-card__btn"
              onClick={() => void invoke("recycle_open").catch(() => {})}
            >
              Open
            </button>
            <button
              type="button"
              className="rb-card__btn rb-card__btn--danger"
              disabled={status.count === 0}
              onClick={async () => {
                await invoke("recycle_empty").catch(() => {});
                refresh?.();
              }}
            >
              Empty
            </button>
          </div>
        </div>

        <div className="rb-card__list">
          {status.items.length === 0 ? (
            <div className="rb-card__empty">Recycle Bin is empty. Drop files onto the tile to delete them.</div>
          ) : (
            status.items.map((item) => (
              <div key={`${item.originalPath}-${item.deletedMs}`} className="rb-card__row">
                <span className="rb-card__name" title={item.originalPath}>
                  {item.name}
                </span>
                <span className="rb-card__size">{formatBytes(item.sizeBytes)}</span>
              </div>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<RecycleStatus>({
  id: "recycle-bin",
  name: "Recycle Bin",
  description: "Shows Recycle Bin count, lets you empty it, and accepts dropped files.",
  category: "apps-files",
  width: 1,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_RECYCLE,
  Tile: RecycleBinTile,
  Card: RecycleCard,
  provider: recycleProvider,
});
