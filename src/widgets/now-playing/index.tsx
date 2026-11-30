import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { mediaProgress, mediaProvider, SAMPLE_MEDIA, sendMediaCommand, type MediaInfo } from "../../providers/media";
import { MediaCard, MediaCover, NextGlyph, PlayPauseGlyph, PrevGlyph } from "../_shared/MediaCard";
import "../_shared/media-widgets.css";

function NowPlayingTile({ data, preview }: TileProps<MediaInfo | null>) {
  const info = data ?? (preview ? SAMPLE_MEDIA : null);
  const pct = Math.round(mediaProgress(info) * 100);

  return (
    <Tile width={5.43} className="np-tile">
      <MediaCover cover={info?.cover ?? null} title={info?.title ?? "Media"} className="np-tile__cover" />
      <div className="np-tile__meta">
        <span className="np-tile__title">{info ? info.title || "Untitled" : "Not playing"}</span>
        <span className="np-tile__artist">{info ? info.artist || info.app_id || "Media" : "No active session"}</span>
      </div>
      <div className="np-tile__actions" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="np-btn" aria-label="Previous" onClick={() => void sendMediaCommand("prev")}>
          <PrevGlyph />
        </button>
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
      <div className="np-progress-edge" aria-hidden="true">
        <div className="np-progress-edge__fill" style={{ width: `${pct}%` }} />
      </div>
    </Tile>
  );
}

export default defineWidget<MediaInfo | null>({
  id: "now-playing",
  name: "Now Playing",
  description: "Cover art, track info, playback controls, and progress bar.",
  category: "media-audio",
  width: 5.43,
  isNew: true,
  sample: SAMPLE_MEDIA,
  Tile: NowPlayingTile,
  Card: MediaCard,
  provider: mediaProvider,
});
