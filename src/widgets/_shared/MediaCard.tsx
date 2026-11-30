import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { formatMediaTime, mediaProgress, sendMediaCommand, type MediaInfo } from "../../providers/media";
import "./media-widgets.css";

export function MediaCover({ cover, title, className }: { cover: string | null; title: string; className?: string }) {
  if (cover) {
    return <img src={cover} alt={title} className={className} />;
  }
  return (
    <span className={`${className ?? ""} media-cover--empty`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l10-2v13" />
        <circle cx="6.5" cy="18" r="2.5" />
        <circle cx="16.5" cy="16" r="2.5" />
      </svg>
    </span>
  );
}

export function PlayPauseGlyph({ playing }: { playing: boolean }) {
  return playing ? (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="5" width="4.2" height="14" rx="1.2" />
      <rect x="13.8" y="5" width="4.2" height="14" rx="1.2" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7 5.2a1 1 0 0 1 1.5-.86l11 6.8a1 1 0 0 1 0 1.72l-11 6.8A1 1 0 0 1 7 18.8V5.2Z" />
    </svg>
  );
}

export function PrevGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="5" y="5.5" width="2.4" height="13" rx="1" />
      <path d="M18.5 6.2a1 1 0 0 0-1.5-.85l-8.5 5.8a1 1 0 0 0 0 1.7l8.5 5.8a1 1 0 0 0 1.5-.85V6.2Z" />
    </svg>
  );
}

export function NextGlyph() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="16.6" y="5.5" width="2.4" height="13" rx="1" />
      <path d="M5.5 6.2a1 1 0 0 1 1.5-.85l8.5 5.8a1 1 0 0 1 0 1.7L7 18.65a1 1 0 0 1-1.5-.85V6.2Z" />
    </svg>
  );
}

export function MediaCard({ data }: TileProps<MediaInfo | null>) {
  const pct = Math.round(mediaProgress(data) * 100);
  return (
    <Card title="Now playing" pill={data?.app_id || undefined}>
      {!data ? (
        <p className="mcard__empty">Nothing playing right now.</p>
      ) : (
        <div className="mcard">
          <div className="mcard__top">
            <MediaCover cover={data.cover} title={data.title} className="mcard__cover" />
            <div className="mcard__info">
              <div className="mcard__title">{data.title || "Untitled"}</div>
              {data.artist && <div className="mcard__artist">{data.artist}</div>}
              {data.album && <div className="mcard__album">{data.album}</div>}
            </div>
          </div>

          <div className="mcard__progress">
            <div className="mcard__track">
              <div className="mcard__fill" style={{ width: `${pct}%` }} />
            </div>
            <div className="mcard__times">
              <span>{formatMediaTime(data.position_ms)}</span>
              <span>{formatMediaTime(data.duration_ms)}</span>
            </div>
          </div>

          <div className="mcard__controls">
            <button type="button" className="mcard__btn" aria-label="Previous track" onClick={() => void sendMediaCommand("prev")}>
              <PrevGlyph />
            </button>
            <button type="button" className="mcard__btn mcard__btn--primary" aria-label={data.playing ? "Pause" : "Play"} onClick={() => void sendMediaCommand("toggle")}>
              <PlayPauseGlyph playing={data.playing} />
            </button>
            <button type="button" className="mcard__btn" aria-label="Next track" onClick={() => void sendMediaCommand("next")}>
              <NextGlyph />
            </button>
          </div>
        </div>
      )}
    </Card>
  );
}
