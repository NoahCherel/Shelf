import { useRef } from "react";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { formatBytes } from "../downloads";
import {
  RecycleCard,
  recycleProvider,
  SAMPLE_RECYCLE,
  useRecycleDrop,
  type RecycleStatus,
} from "../recycle-bin";
import "./trash.css";

export function TrashTile({ data, preview, refresh }: TileProps<RecycleStatus>) {
  const wrapRef = useRef<HTMLDivElement>(null);
  useRecycleDrop(wrapRef, preview, refresh);
  const status = data ?? (preview ? SAMPLE_RECYCLE : { count: 0, sizeBytes: 0, items: [] });
  const full = status.count > 0;

  return (
    <div ref={wrapRef} data-recycle-drop="true">
      <Tile width={1.9} className={`tr-tile ${full ? "tr-tile--full" : ""}`}>
        <svg className="tr-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 7h16" />
          <path d="M9 4h6" />
          <path d="M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12" />
        </svg>
        <div className="tr-tile__meta">
          <span className="tr-tile__title">Trash</span>
          <span className="tr-tile__sub">
            {full ? `${status.count} · ${formatBytes(status.sizeBytes)}` : "Empty"}
          </span>
        </div>
      </Tile>
    </div>
  );
}

export default defineWidget<RecycleStatus>({
  id: "trash",
  name: "Trash",
  description: "Compact Recycle Bin tile showing item count and total size.",
  category: "apps-files",
  width: 1.9,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_RECYCLE,
  Tile: TrashTile,
  Card: RecycleCard,
  provider: recycleProvider,
});
