import { useEffect, useState } from "react";
import { formatCountdown, useTimers } from "../../core/timers";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { NextGlyph, PlayPauseGlyph } from "../_shared/MediaCard";
import "../_shared/timers.css";

function useLiveTick(running: boolean, onTick: () => void, intervalMs = 250) {
  const [, setNow] = useState(Date.now());
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      onTick();
      setNow(Date.now());
    }, intervalMs);
    return () => clearInterval(id);
  }, [running, onTick, intervalMs]);
}

function PomodoroTile({ preview }: TileProps<null>) {
  const pomo = useTimers((s) => s.pomodoro);
  const tick = useTimers((s) => s.tick);
  const toggle = useTimers((s) => s.togglePomodoro);
  const skip = useTimers((s) => s.skipPomodoro);

  useLiveTick(!preview && pomo.running, tick);

  const rem = preview
    ? 25 * 60_000
    : pomo.running && pomo.endsAt !== null
      ? Math.max(0, pomo.endsAt - Date.now())
      : pomo.remainingMs;

  const phaseLabel = pomo.phase === "focus" ? "Focus" : pomo.phase === "shortBreak" ? "Break" : "Long Break";

  return (
    <Tile width={3.16} className="tm-tile tm-tile--pomo">
      <div className="tm-tile__left">
        <div className="tm-tile__head">
          <span className="tm-tile__label--pomo">{preview ? "Focus" : phaseLabel}</span>
          <span className="tm-tile__round">
            {preview ? "1/4" : `${pomo.round}/${pomo.totalRounds}`}
          </span>
        </div>
        <span className="tm-tile__time">{formatCountdown(rem)}</span>
      </div>
      <div className="tm-tile__btns" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="tm-btn" aria-label="Skip round" onClick={() => !preview && skip()}>
          <NextGlyph />
        </button>
        <button
          type="button"
          className="tm-btn tm-btn--pomo"
          aria-label={pomo.running ? "Pause focus" : "Start focus"}
          onClick={() => !preview && toggle()}
        >
          <PlayPauseGlyph playing={!preview && pomo.running} />
        </button>
      </div>
    </Tile>
  );
}

function PomodoroCard() {
  const pomo = useTimers((s) => s.pomodoro);
  const tick = useTimers((s) => s.tick);
  const toggle = useTimers((s) => s.togglePomodoro);
  const skip = useTimers((s) => s.skipPomodoro);
  const reset = useTimers((s) => s.resetPomodoro);
  const setDurations = useTimers((s) => s.setPomodoroDurations);

  useLiveTick(pomo.running, tick);

  const rem = pomo.running && pomo.endsAt !== null ? Math.max(0, pomo.endsAt - Date.now()) : pomo.remainingMs;

  return (
    <Card title="Pomodoro" pill={`Round ${pomo.round}/${pomo.totalRounds}`}>
      <div className="tm-card">
        <div className="tm-card__big">{formatCountdown(rem)}</div>
        <div className="tm-card__actions">
          <button type="button" className="tm-card__btn tm-card__btn--primary" onClick={toggle}>
            {pomo.running ? "Pause" : "Start"}
          </button>
          <button type="button" className="tm-card__btn" onClick={skip}>
            Skip
          </button>
          <button type="button" className="tm-card__btn" onClick={reset}>
            Reset
          </button>
        </div>
        <div className="tm-card__inputs">
          <label>
            Focus{" "}
            <input
              type="number"
              className="tm-card__num"
              min={1}
              max={120}
              value={pomo.focusMin}
              onChange={(e) => setDurations(Math.max(1, Number(e.target.value) || 25), pomo.shortBreakMin, pomo.longBreakMin)}
            />
          </label>
          <label>
            Break{" "}
            <input
              type="number"
              className="tm-card__num"
              min={1}
              max={60}
              value={pomo.shortBreakMin}
              onChange={(e) => setDurations(pomo.focusMin, Math.max(1, Number(e.target.value) || 5), pomo.longBreakMin)}
            />
          </label>
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "pomodoro",
  name: "Pomodoro",
  description: "Focus and break timer with rounds and alert sound.",
  category: "productivity",
  width: 3.16,
  isNew: true,
  sample: null,
  Tile: PomodoroTile,
  Card: PomodoroCard,
});
