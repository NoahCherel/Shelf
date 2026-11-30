import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { mediaProgress, mediaProvider, SAMPLE_MEDIA, sendMediaCommand, type MediaInfo } from "../../providers/media";
import { MediaCard, MediaCover, NextGlyph, PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/media-widgets.css";

function NowPlayingBarTile({ data, preview }: TileProps<MediaInfo | null>) {
  const info = data ?? (preview ? SAMPLE_MEDIA : null);
  const pct = Math.round(mediaProgress(info) * 100);

  return (
    <Tile width={4.83} className="np-tile">
      <MediaCover cover={info?.cover ?? null} title={info?.title ?? "Media"} className="np-tile__cover" />
      <div className="np-bar__mid">
        <div className="np-tile__meta">
          <span className="np-tile__title">{info ? info.title || "Untitled" : "Not playing"}</span>
          <span className="np-tile__artist">{info ? info.artist || info.app_id || "Media" : "No active session"}</span>
        </div>
        <div className="np-bar__track" aria-hidden="true">
          <div className="np-bar__fill" style={{ width: `${pct}%` }} />
        </div>
      </div>
      <div className="np-tile__actions" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="np-btn np-btn--play"
          aria-label={info?.playing ? "Pause" : "Play"}
          onClick={() => void sendMediaCommand("toggle")}
        >
          <PlayPauseGlyph playing={Boolean(info?.playing)} />
        </button>
        <button type="button" className="np-btn" aria-label="Next" onClick={() => void sendMediaCommand("next")}>
          <NextGlyph />
        </button>
      </div>
    </Tile>
  );
}

export default defineWidget<MediaInfo | null>({
  id: "now-playing-bar",
  name: "Now Playing Bar",
  description: "Track info with inline progress bar, play/pause, and next.",
  category: "media-audio",
  width: 4.83,
  isNew: true,
  sample: SAMPLE_MEDIA,
  Tile: NowPlayingBarTile,
  Card: MediaCard,
  provider: mediaProvider,
});
