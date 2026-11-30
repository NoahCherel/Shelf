import { useEffect, useState } from "react";
import { formatCountdown, useTimers } from "../../core/timers";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/timers.css";

function TimerTile({ preview }: TileProps<null>) {
  const timer = useTimers((s) => s.timer);
  const tick = useTimers((s) => s.tick);
  const toggle = useTimers((s) => s.toggleTimer);
  const [, setNow] = useState(Date.now());

  useEffect(() => {
    if (preview || !timer.running) return;
    const id = setInterval(() => {
      tick();
      setNow(Date.now());
    }, 250);
    return () => clearInterval(id);
  }, [preview, timer.running, tick]);

  const rem = preview
    ? 5 * 60_000
    : timer.running && timer.endsAt !== null
      ? Math.max(0, timer.endsAt - Date.now())
      : timer.remainingMs;

  return (
    <Tile width={2.97} className="tm-tile tm-tile--timer">
      <div className="tm-tile__left">
        <div className="tm-tile__head">
          <span className="tm-tile__label--timer">Timer</span>
        </div>
        <span className="tm-tile__time">{formatCountdown(rem)}</span>
      </div>
      <div className="tm-tile__btns" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="tm-btn tm-btn--timer"
          aria-label={timer.running ? "Pause timer" : "Start timer"}
          onClick={() => !preview && toggle()}
        >
          <PlayPauseGlyph playing={!preview && timer.running} />
        </button>
      </div>
    </Tile>
  );
}

function TimerCard() {
  const timer = useTimers((s) => s.timer);
  const tick = useTimers((s) => s.tick);
  const toggle = useTimers((s) => s.toggleTimer);
  const reset = useTimers((s) => s.resetTimer);
  const setDuration = useTimers((s) => s.setTimerDuration);
  const addPreset = useTimers((s) => s.addTimerPreset);
  const [, setNow] = useState(Date.now());
  const [mins, setMins] = useState(String(Math.round(timer.durationMs / 60_000)));
  const [secs, setSecs] = useState("0");

  useEffect(() => {
    if (!timer.running) return;
    const id = setInterval(() => {
      tick();
      setNow(Date.now());
    }, 250);
    return () => clearInterval(id);
  }, [timer.running, tick]);

  const rem = timer.running && timer.endsAt !== null ? Math.max(0, timer.endsAt - Date.now()) : timer.remainingMs;

  const applyCustom = () => {
    const ms = ((Number(mins) || 0) * 60 + (Number(secs) || 0)) * 1000;
    if (ms >= 1000) {
      setDuration(ms);
      addPreset(ms);
    }
  };

  return (
    <Card title="Timer">
      <div className="tm-card">
        <div className="tm-card__big">{formatCountdown(rem)}</div>
        <div className="tm-card__actions">
          <button type="button" className="tm-card__btn tm-card__btn--primary" onClick={toggle}>
            {timer.running ? "Pause" : "Start"}
          </button>
          <button type="button" className="tm-card__btn" onClick={reset}>
            Reset
          </button>
        </div>
        <div className="tm-card__presets">
          {timer.presetsMs.map((p) => (
            <button key={p} type="button" className="tm-card__btn" onClick={() => setDuration(p)}>
              {formatCountdown(p)}
            </button>
          ))}
        </div>
        <div className="tm-card__inputs">
          <input type="number" className="tm-card__num" aria-label="Minutes" min={0} value={mins} onChange={(e) => setMins(e.target.value)} />
          <span>m</span>
          <input type="number" className="tm-card__num" aria-label="Seconds" min={0} max={59} value={secs} onChange={(e) => setSecs(e.target.value)} />
          <span>s</span>
          <button type="button" className="tm-card__btn" onClick={applyCustom}>
            Set
          </button>
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "timer",
  name: "Timer",
  description: "Quick countdown timer with presets and alert sound.",
  category: "productivity",
  width: 2.97,
  isNew: true,
  sample: null,
  Tile: TimerTile,
  Card: TimerCard,
});
