import { useEffect, useState } from "react";
import type { Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { formatBytes } from "../downloads";
import "./storage.css";

export interface StorageVolume {
  mount: string;
  label: string;
  totalBytes: number;
  availableBytes: number;
  usedBytes: number;
  usedPct: number;
  fullInDays: number | null;
}

interface FolderSize {
  name: string;
  path: string;
  sizeBytes: number;
  /** Counting stopped early, so the folder holds at least this much. */
  partial?: boolean;
}

const SAMPLE_VOLUMES: StorageVolume[] = [
  {
    mount: "C:\\",
    label: "Windows",
    totalBytes: 1_000_000_000_000,
    availableBytes: 280_000_000_000,
    usedBytes: 720_000_000_000,
    usedPct: 72,
    fullInDays: null,
  },
];

const storageProvider: Provider<StorageVolume[]> = {
  id: "storage",
  intervalMs: 60_000,
  fetch: async () => invoke<StorageVolume[]>("storage_volumes"),
};

export function StorageTile({ data, preview }: TileProps<StorageVolume[]>) {
  const vols = data ?? (preview ? SAMPLE_VOLUMES : []);
  const main = vols[0];
  const pct = main ? Math.round(main.usedPct) : 0;

  return (
    <Tile width={2.56} className="sto-tile">
      <div className="sto-tile__top">
        <span className="sto-tile__brand">
          <svg className="sto-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="M3 14h18" />
            <circle cx="17" cy="16.5" r="0.8" fill="currentColor" />
          </svg>
          <span className="sto-tile__title">Storage</span>
        </span>
        <span className="sto-tile__pct">{pct}%</span>
      </div>
      <div className="sto-tile__sub">
        {main
          ? main.fullInDays != null
            ? `Full in ${main.fullInDays} days`
            : `${formatBytes(main.availableBytes)} free of ${formatBytes(main.totalBytes)}`
          : "Loading drives…"}
      </div>
      <div className="sto-tile__track">
        <div className="sto-tile__fill" data-level={pct >= 90 ? "full" : pct >= 75 ? "warn" : undefined} style={{ width: `${Math.min(100, Math.max(4, pct))}%` }} />
      </div>
    </Tile>
  );
}

export function StorageCard({ data }: TileProps<StorageVolume[]>) {
  const vols = data ?? SAMPLE_VOLUMES;
  const [selected, setSelected] = useState(vols[0]?.mount ?? "C:\\");
  const [folders, setFolders] = useState<FolderSize[]>([]);
  const active = vols.find((v) => v.mount === selected) ?? vols[0];

  useEffect(() => {
    if (!active) return;
    let alive = true;
    void invoke<FolderSize[]>("storage_top_folders", { mount: active.mount })
      .then((res) => {
        if (alive && Array.isArray(res)) setFolders(res);
      })
      .catch(() => {
        if (alive) setFolders([]);
      });
    return () => {
      alive = false;
    };
  }, [active?.mount]);

  return (
    <Card title="Storage">
      <div className="sto-card">
        <div className="sto-card__drives">
          {vols.map((v) => (
            <button
              key={v.mount}
              type="button"
              className={`sto-card__drive ${v.mount === active?.mount ? "sto-card__drive--on" : ""}`}
              onClick={() => setSelected(v.mount)}
            >
              {v.mount.replace(/\\$/, "")} {v.label !== v.mount ? v.label : ""}
            </button>
          ))}
        </div>

        {active && (
          <div className="sto-card__summary">
            <span>{formatBytes(active.usedBytes)} used</span>
            <span>{formatBytes(active.availableBytes)} free</span>
          </div>
        )}

        <div className="sto-card__folders">
          {folders.length === 0 ? (
            <div className="sto-tile__sub" style={{ textAlign: "center", padding: "12px 0" }}>
              Scanning top folders…
            </div>
          ) : (
            folders.map((f) => (
              <button
                key={f.path}
                type="button"
                className="sto-card__folder"
                onClick={() => void invoke("open_local_path", { path: f.path }).catch(() => {})}
              >
                <span>{f.name}</span>
                <span className="sto-card__fsize">{f.partial ? "≥ " : ""}{formatBytes(f.sizeBytes)}</span>
              </button>
            ))
          )}
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<StorageVolume[]>({
  id: "storage",
  name: "Storage",
  description: "Monitors drive usage, predicts when disks fill up, and inspects top folders.",
  category: "apps-files",
  width: 2.56,
  cardWidth: 330,
  isNew: true,
  sample: SAMPLE_VOLUMES,
  Tile: StorageTile,
  Card: StorageCard,
  provider: storageProvider,
});
