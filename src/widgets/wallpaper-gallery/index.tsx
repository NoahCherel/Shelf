import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Tile } from "../../design/parts/Tile";
import {
  CURATED_WALLPAPERS,
  SAMPLE_WALLPAPER,
  searchUnsplashWallpapers,
  UNSPLASH_SECRET,
  wallpaperProvider,
  type WallpaperChoice,
  type WallpaperInfo,
} from "../../providers/online";
import "./wallpaper-gallery.css";

export function WallpaperGalleryTile({ data, preview }: TileProps<WallpaperInfo>) {
  const info = data ?? (preview ? SAMPLE_WALLPAPER : SAMPLE_WALLPAPER);
  return (
    <Tile width={1} className="wp-tile">
      {info.dataUrl ? (
        <img className="wp-tile__img" src={info.dataUrl} alt="Current wallpaper" />
      ) : (
        <span style={{ fontSize: 11, color: "var(--ink-mute)" }}>Wallpaper</span>
      )}
    </Tile>
  );
}

export function WallpaperGalleryCard() {
  const [tab, setTab] = useState<"unsplash" | "windows" | "macbook">("unsplash");
  const [unsplashItems, setUnsplashItems] = useState<WallpaperChoice[]>([]);
  const [hasUnsplashKey, setHasUnsplashKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const wallpaper = useSettings((s) => s.wallpaper);
  const update = useSettings((s) => s.update);

  useEffect(() => {
    void invoke<boolean>("secret_has", { id: UNSPLASH_SECRET })
      .then((has) => {
        setHasUnsplashKey(Boolean(has));
        if (has) {
          void searchUnsplashWallpapers().then(setUnsplashItems).catch(() => {});
        }
      })
      .catch(() => {});
  }, []);

  const items =
    tab === "unsplash" && unsplashItems.length > 0
      ? unsplashItems
      : CURATED_WALLPAPERS.filter((w) => w.tab === tab);

  const applyWallpaper = async (url: string) => {
    setBusy(true);
    try {
      await invoke("wallpaper_set_url", { url });
      refresh(wallpaperProvider);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card title="Wallpaper Gallery">
      <div className="wp-card">
        <div className="wp-card__tabs">
          {(["unsplash", "windows", "macbook"] as const).map((t) => (
            <button
              key={t}
              type="button"
              className={`wp-card__tab ${tab === t ? "wp-card__tab--on" : ""}`}
              onClick={() => setTab(t)}
            >
              {t === "unsplash" ? "Unsplash" : t === "windows" ? "Windows" : "MacBook"}
            </button>
          ))}
        </div>

        <div className="wp-card__grid">
          {items.map((w) => (
            <button
              key={w.id}
              type="button"
              className="wp-card__item"
              disabled={busy}
              title={`Set "${w.title}" as desktop wallpaper`}
              onClick={() => void applyWallpaper(w.url)}
            >
              <img src={w.url} alt={w.title} />
            </button>
          ))}
        </div>

        <div className="wp-card__foot">
          <span>Auto rotate</span>
          <div className="wp-card__tabs">
            {(["manual", "daily", "weekly"] as const).map((s) => (
              <button
                key={s}
                type="button"
                className={`wp-card__tab ${wallpaper.schedule === s ? "wp-card__tab--on" : ""}`}
                onClick={() => update({ wallpaper: { schedule: s } })}
              >
                {s}
              </button>
            ))}
          </div>
        </div>

        {!hasUnsplashKey && tab === "unsplash" && (
          <ConnectCard
            guide="Optional: add an Unsplash Access Key for live landscape searches."
            fields={[{ id: UNSPLASH_SECRET, label: "Unsplash Access Key", placeholder: "Access Key…", secret: true }]}
            onConnect={async () => {
              const list = await searchUnsplashWallpapers();
              setUnsplashItems(list);
              setHasUnsplashKey(true);
            }}
          />
        )}
      </div>
    </Card>
  );
}

export default defineWidget<WallpaperInfo>({
  id: "wallpaper-gallery",
  name: "Wallpaper Gallery",
  description: "Shows your current desktop wallpaper and applies curated Unsplash, Windows, or MacBook wallpapers.",
  category: "online-mail",
  width: 1,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WALLPAPER,
  Tile: WallpaperGalleryTile,
  Card: WallpaperGalleryCard,
  provider: wallpaperProvider,
});
