import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { mediaProvider, SAMPLE_MEDIA, sendMediaCommand, type MediaInfo } from "../../providers/media";
import { MediaCard, MediaCover, PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/media-widgets.css";

function NowPlayingCompactTile({ data, preview }: TileProps<MediaInfo | null>) {
  const info = data ?? (preview ? SAMPLE_MEDIA : null);

  return (
    <Tile width={4.53} className="np-tile">
      <MediaCover cover={info?.cover ?? null} title={info?.title ?? "Media"} className="np-tile__cover" />
      <div className="np-tile__meta">
        <span className="np-tile__title">{info ? info.title || "Untitled" : "Not playing"}</span>
        <span className="np-tile__artist">{info ? info.artist || info.app_id || "Media" : "No active session"}</span>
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
      </div>
    </Tile>
  );
}

export default defineWidget<MediaInfo | null>({
  id: "now-playing-compact",
  name: "Now Playing (compact)",
  description: "Cover art, track info, and a single play/pause button.",
  category: "media-audio",
  width: 4.53,
  isNew: true,
  sample: SAMPLE_MEDIA,
  Tile: NowPlayingCompactTile,
  Card: MediaCard,
  provider: mediaProvider,
});
