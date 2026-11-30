import { useEffect, useState } from "react";
import { formatStopwatch, useTimers } from "../../core/timers";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/timers.css";

function StopwatchTile({ preview }: TileProps<null>) {
  const sw = useTimers((s) => s.stopwatch);
  const toggle = useTimers((s) => s.toggleStopwatch);
  const lap = useTimers((s) => s.lapStopwatch);
  const [, setNow] = useState(Date.now());

  useEffect(() => {
    if (preview || !sw.running) return;
    const id = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(id);
  }, [preview, sw.running]);

  const elapsed = preview ? 42_300 : sw.elapsedMs + (sw.running && sw.startedAt ? Date.now() - sw.startedAt : 0);

  return (
    <Tile width={3.14} className="tm-tile">
      <div className="tm-tile__left">
        <div className="tm-tile__head">
          <span className="tm-tile__label--sw">Stopwatch</span>
        </div>
        <span className="tm-tile__time">{formatStopwatch(elapsed)}</span>
      </div>
      <div className="tm-tile__btns" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="tm-btn" aria-label="Lap" onClick={() => !preview && lap()}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
            <path d="M5 4v16M5 5h10l-2 4 2 4H5" />
          </svg>
        </button>
        <button
          type="button"
          className="tm-btn tm-btn--sw"
          aria-label={sw.running ? "Pause stopwatch" : "Start stopwatch"}
          onClick={() => !preview && toggle()}
        >
          <PlayPauseGlyph playing={!preview && sw.running} />
        </button>
      </div>
    </Tile>
  );
}

function StopwatchCard() {
  const sw = useTimers((s) => s.stopwatch);
  const toggle = useTimers((s) => s.toggleStopwatch);
  const lap = useTimers((s) => s.lapStopwatch);
  const reset = useTimers((s) => s.resetStopwatch);
  const [, setNow] = useState(Date.now());

  useEffect(() => {
    if (!sw.running) return;
    const id = setInterval(() => setNow(Date.now()), 50);
    return () => clearInterval(id);
  }, [sw.running]);

  const elapsed = sw.elapsedMs + (sw.running && sw.startedAt ? Date.now() - sw.startedAt : 0);

  return (
    <Card title="Stopwatch" pill={sw.laps.length > 0 ? `${sw.laps.length} laps` : undefined}>
      <div className="tm-card">
        <div className="tm-card__big">{formatStopwatch(elapsed)}</div>
        <div className="tm-card__actions">
          <button type="button" className="tm-card__btn tm-card__btn--primary" onClick={toggle}>
            {sw.running ? "Pause" : "Start"}
          </button>
          <button type="button" className="tm-card__btn" onClick={lap}>
            Lap
          </button>
          <button type="button" className="tm-card__btn" onClick={reset}>
            Reset
          </button>
        </div>
        {sw.laps.length > 0 && (
          <div className="tm-card__laps">
            {sw.laps.map((l) => (
              <div key={l.index} className="tm-card__lap">
                <span>Lap {l.index}</span>
                <span>+{formatStopwatch(l.lapMs)}</span>
                <span>{formatStopwatch(l.totalMs)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "stopwatch",
  name: "Stopwatch",
  description: "Precision stopwatch with lap splits.",
  category: "productivity",
  width: 3.14,
  isNew: true,
  sample: null,
  Tile: StopwatchTile,
  Card: StopwatchCard,
});
