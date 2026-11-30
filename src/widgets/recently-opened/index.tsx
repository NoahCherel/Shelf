import type { Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./recently-opened.css";

export interface RecentFileItem {
  id: string;
  name: string;
  kind: string;
  detail: string | null;
}

const SAMPLE_RECENT: RecentFileItem[] = [
  { id: "sample:1", name: "roadmap.md", kind: "file", detail: null },
  { id: "sample:2", name: "budget.xlsx", kind: "file", detail: null },
  { id: "sample:3", name: "mockup.fig", kind: "file", detail: null },
];

const recentFilesProvider: Provider<RecentFileItem[]> = {
  id: "recently-opened",
  intervalMs: 15_000,
  fetch: async () => invoke<RecentFileItem[]>("search_recent_files"),
};

function chipLabel(name: string): string {
  const ext = name.includes(".") ? name.split(".").pop()?.slice(0, 3).toUpperCase() : "";
  return ext || name.slice(0, 2).toUpperCase();
}

export function RecentlyOpenedTile({ data, preview }: TileProps<RecentFileItem[]>) {
  const items = (data ?? (preview ? SAMPLE_RECENT : [])).slice(0, 3);

  return (
    <Tile width={1.75} className="ro-tile">
      <svg className="ro-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
        <path d="M3 3v5h5" />
        <path d="M12 7v5l3 2" />
      </svg>
      <div className="ro-tile__chips">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className="ro-tile__chip"
            title={item.name}
            onClick={(e) => {
              e.stopPropagation();
              if (!preview) void invoke("search_open", { id: item.id }).catch(() => {});
            }}
          >
            {chipLabel(item.name)}
          </button>
        ))}
      </div>
    </Tile>
  );
}

export function RecentlyOpenedCard({ data, refresh }: TileProps<RecentFileItem[]>) {
  const items = data ?? SAMPLE_RECENT;
  return (
    <Card title="Recently Opened">
      <div className="ro-card">
        {items.length === 0 ? (
          <div className="ro-card__empty">No recently opened items.</div>
        ) : (
          items.slice(0, 12).map((item) => (
            <div key={item.id} className="ro-card__row">
              <button
                type="button"
                className="ro-card__open"
                onClick={() => void invoke("search_open", { id: item.id }).catch(() => {})}
              >
                {item.name}
              </button>
              <button
                type="button"
                className="ro-card__forget"
                onClick={async () => {
                  await invoke("search_forget_file", { id: item.id }).catch(() => {});
                  refresh?.();
                }}
              >
                Forget
              </button>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

export default defineWidget<RecentFileItem[]>({
  id: "recently-opened",
  name: "Recently Opened",
  description: "Quick access to your recently opened Windows files and items.",
  category: "apps-files",
  width: 1.75,
  cardWidth: 300,
  isNew: true,
  sample: SAMPLE_RECENT,
  Tile: RecentlyOpenedTile,
  Card: RecentlyOpenedCard,
  provider: recentFilesProvider,
});
