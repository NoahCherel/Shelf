import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { mediaProgress, mediaProvider, SAMPLE_MEDIA, sendMediaCommand, type MediaInfo } from "../../providers/media";
import { MediaCard, PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/media-widgets.css";

const R = 18;
const C = 2 * Math.PI * R;

function NowPlayingMiniTile({ data, preview }: TileProps<MediaInfo | null>) {
  const info = data ?? (preview ? SAMPLE_MEDIA : null);
  const progress = mediaProgress(info);

  return (
    <Tile width={1} className="np-mini">
      <div className="np-mini__wrap" onClick={(e) => e.stopPropagation()}>
        <svg viewBox="0 0 44 44" className="np-mini__ring" aria-hidden="true">
          <circle cx="22" cy="22" r={R} fill="none" stroke="var(--track)" strokeWidth="3" />
          <circle
            cx="22"
            cy="22"
            r={R}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
          />
        </svg>
        <button
          type="button"
          className="np-mini__btn"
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
  id: "now-playing-mini",
  name: "Now Playing Mini",
  description: "Square play/pause button with a circular progress ring.",
  category: "media-audio",
  width: 1,
  isNew: true,
  sample: SAMPLE_MEDIA,
  Tile: NowPlayingMiniTile,
  Card: MediaCard,
  provider: mediaProvider,
});
