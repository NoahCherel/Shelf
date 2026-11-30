import type { Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./downloads.css";

export interface DownloadEntry {
  name: string;
  path: string;
  sizeBytes: number;
  modifiedMs: number;
  isDir: boolean;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024;
  let idx = 0;
  while (v >= 1024 && idx < units.length - 1) {
    v /= 1024;
    idx++;
  }
  return `${v >= 10 ? v.toFixed(0) : v.toFixed(1)} ${units[idx]}`;
}

const SAMPLE_DOWNLOADS: DownloadEntry[] = [
  {
    name: "shelf-setup-x64.exe",
    path: "C:\\Users\\demo\\Downloads\\shelf-setup-x64.exe",
    sizeBytes: 18_450_000,
    modifiedMs: Date.now() - 12 * 60_000,
    isDir: false,
  },
  {
    name: "invoice-nov.pdf",
    path: "C:\\Users\\demo\\Downloads\\invoice-nov.pdf",
    sizeBytes: 420_000,
    modifiedMs: Date.now() - 3 * 3600_000,
    isDir: false,
  },
];

const downloadsProvider: Provider<DownloadEntry[]> = {
  id: "downloads",
  intervalMs: 15_000,
  fetch: async () => invoke<DownloadEntry[]>("downloads_list", { limit: 15 }),
};

export function DownloadsTile({ data, preview }: TileProps<DownloadEntry[]>) {
  const list = data ?? (preview ? SAMPLE_DOWNLOADS : []);
  const latest = list[0];

  return (
    <Tile
      width={3.45}
      className="dl-tile"
      onClick={() => {
        if (!preview && latest) void invoke("open_local_path", { path: latest.path }).catch(() => {});
      }}
    >
      <span className="dl-tile__badge" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 4v12" />
          <path d="m7 11 5 5 5-5" />
          <path d="M5 20h14" />
        </svg>
      </span>
      <div className="dl-tile__meta">
        <span className="dl-tile__kicker">DOWNLOADS</span>
        <span className="dl-tile__name">{latest ? latest.name : "No files"}</span>
        <span className="dl-tile__sub">
          {latest
            ? `${new Date(latest.modifiedMs).toLocaleDateString()} · ${formatBytes(latest.sizeBytes)}`
            : "Folder is empty"}
        </span>
      </div>
    </Tile>
  );
}

export function DownloadsCard({ data }: TileProps<DownloadEntry[]>) {
  const list = data ?? SAMPLE_DOWNLOADS;
  return (
    <Card title="Downloads">
      <div className="dl-card">
        {list.length === 0 ? (
          <div className="dl-tile__sub" style={{ textAlign: "center", padding: "14px 0" }}>
            Downloads folder is empty.
          </div>
        ) : (
          list.map((item) => (
            <button
              key={item.path}
              type="button"
              className="dl-card__item"
              onClick={() => void invoke("open_local_path", { path: item.path }).catch(() => {})}
            >
              <span className="dl-card__name">{item.name}</span>
              <span className="dl-card__size">{item.isDir ? "Folder" : formatBytes(item.sizeBytes)}</span>
            </button>
          ))
        )}
      </div>
    </Card>
  );
}

export default defineWidget<DownloadEntry[]>({
  id: "downloads",
  name: "Downloads",
  description: "Shows the newest file in Downloads and opens it in one click.",
  category: "apps-files",
  width: 3.45,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_DOWNLOADS,
  Tile: DownloadsTile,
  Card: DownloadsCard,
  provider: downloadsProvider,
});
