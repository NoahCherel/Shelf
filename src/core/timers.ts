import { create } from "zustand";
import { STORE } from "./names";
import { useSettings } from "./settings";
import { invoke, listen } from "./tauri";
import { showToast } from "./toast";
import { windowLabel } from "./windowLabel";

export type PomodoroPhase = "focus" | "shortBreak" | "longBreak";

export interface PomodoroSession {
  startMs: number;
  endMs: number;
}

export interface TimersData {
  pomodoro: {
    phase: PomodoroPhase;
    round: number;
    totalRounds: number;
    focusMin: number;
    shortBreakMin: number;
    longBreakMin: number;
    running: boolean;
    remainingMs: number;
    endsAt: number | null;
    startedAt: number | null;
    completedToday: { date: string; count: number; sessions: PomodoroSession[] };
  };
  timer: {
    running: boolean;
    durationMs: number;
    remainingMs: number;
    endsAt: number | null;
    presetsMs: number[];
  };
  stopwatch: {
    running: boolean;
    elapsedMs: number;
    startedAt: number | null;
    laps: { index: number; lapMs: number; totalMs: number }[];
  };
}

function todayKey(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function defaultTimers(): TimersData {
  return {
    pomodoro: {
      phase: "focus",
      round: 1,
      totalRounds: 4,
      focusMin: 25,
      shortBreakMin: 5,
      longBreakMin: 15,
      running: false,
      remainingMs: 25 * 60_000,
      endsAt: null,
      startedAt: null,
      completedToday: { date: todayKey(), count: 0, sessions: [] },
    },
    timer: {
      running: false,
      durationMs: 5 * 60_000,
      remainingMs: 5 * 60_000,
      endsAt: null,
      presetsMs: [60_000, 300_000, 600_000, 1_500_000],
    },
    stopwatch: {
      running: false,
      elapsedMs: 0,
      startedAt: null,
      laps: [],
    },
  };
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function formatStopwatch(ms: number): string {
  const clamped = Math.max(0, ms);
  const totalSec = Math.floor(clamped / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const tenths = Math.floor((clamped % 1000) / 100);
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${tenths}`;
}

function phaseDurationMs(p: TimersData["pomodoro"], phase: PomodoroPhase): number {
  if (phase === "focus") return p.focusMin * 60_000;
  if (phase === "shortBreak") return p.shortBreakMin * 60_000;
  return p.longBreakMin * 60_000;
}

function alertDone(id: string, title: string, body: string, target: string) {
  const tone = useSettings.getState().alertTone;
  if (tone !== "none") {
    void invoke("play_tone", { name: tone }).catch(() => {});
  }
  showToast({ id, title, body, sound: false, action: { label: "Open", target } });
}

interface TimersStore extends TimersData {
  load(): Promise<void>;
  tick(now?: number): void;
  togglePomodoro(): void;
  skipPomodoro(): void;
  resetPomodoro(): void;
  setPomodoroDurations(focusMin: number, shortBreakMin: number, longBreakMin: number): void;
  toggleTimer(): void;
  resetTimer(): void;
  setTimerDuration(ms: number): void;
  addTimerPreset(ms: number): void;
  toggleStopwatch(): void;
  lapStopwatch(): void;
  resetStopwatch(): void;
}

function dataOf(s: TimersStore): TimersData {
  return { pomodoro: s.pomodoro, timer: s.timer, stopwatch: s.stopwatch };
}

function save(s: TimersStore) {
  invoke("store_save", { name: STORE.timers, value: dataOf(s) }).catch(() => {});
}

export const useTimers = create<TimersStore>((set, get) => ({
  ...defaultTimers(),
  async load() {
    const saved = (await invoke<Partial<TimersData> | null>("store_load", { name: STORE.timers }).catch(() => null)) ?? null;
    if (!saved || typeof saved !== "object") return;
    const d = defaultTimers();
    set({
      pomodoro: saved.pomodoro ? { ...d.pomodoro, ...saved.pomodoro } : d.pomodoro,
      timer: saved.timer ? { ...d.timer, ...saved.timer } : d.timer,
      stopwatch: saved.stopwatch ? { ...d.stopwatch, ...saved.stopwatch } : d.stopwatch,
    });
  },
  tick(now = Date.now()) {
    // Only the main dock ends a countdown, so it rings once; other windows draw from endsAt.
    if (windowLabel() !== "dock") return;
    const s = get();
    let changed = false;
    let nextPomo = s.pomodoro;
    let nextTimer = s.timer;

    if (s.pomodoro.running && s.pomodoro.endsAt !== null) {
      const rem = s.pomodoro.endsAt - now;
      if (rem <= 0) {
        changed = true;
        const today = todayKey(new Date(now));
        const baseToday = s.pomodoro.completedToday.date === today ? s.pomodoro.completedToday : { date: today, count: 0, sessions: [] };
        const completedToday =
          s.pomodoro.phase === "focus"
            ? {
                date: today,
                count: baseToday.count + 1,
                sessions: [...baseToday.sessions, { startMs: s.pomodoro.startedAt ?? now - s.pomodoro.focusMin * 60_000, endMs: now }],
              }
            : baseToday;
        const nextPhase: PomodoroPhase =
          s.pomodoro.phase === "focus" ? (s.pomodoro.round >= s.pomodoro.totalRounds ? "longBreak" : "shortBreak") : "focus";
        const nextRound =
          s.pomodoro.phase === "focus" ? s.pomodoro.round : s.pomodoro.round >= s.pomodoro.totalRounds ? 1 : s.pomodoro.round + 1;
        nextPomo = {
          ...s.pomodoro,
          phase: nextPhase,
          round: nextRound,
          running: false,
          remainingMs: phaseDurationMs(s.pomodoro, nextPhase),
          endsAt: null,
          startedAt: null,
          completedToday,
        };
        alertDone(
          "pomodoro-done",
          s.pomodoro.phase === "focus" ? "Focus session complete" : "Break finished",
          nextPhase === "focus" ? "Ready for the next focus round." : "Time to take a break.",
          "widget:pomodoro",
        );
      }
    }

    if (s.timer.running && s.timer.endsAt !== null) {
      const rem = s.timer.endsAt - now;
      if (rem <= 0) {
        changed = true;
        nextTimer = { ...s.timer, running: false, remainingMs: 0, endsAt: null };
        alertDone("timer-done", "Timer finished", "Your countdown has ended.", "widget:timer");
      }
    }

    if (changed) {
      set({ pomodoro: nextPomo, timer: nextTimer });
      save(get());
    }
  },
  togglePomodoro() {
    const p = get().pomodoro;
    const now = Date.now();
    const next = p.running
      ? { ...p, running: false, remainingMs: Math.max(0, (p.endsAt ?? now) - now), endsAt: null }
      : { ...p, running: true, endsAt: now + p.remainingMs, startedAt: p.startedAt ?? now };
    set({ pomodoro: next });
    save(get());
  },
  skipPomodoro() {
    const p = get().pomodoro;
    const nextPhase: PomodoroPhase = p.phase === "focus" ? (p.round >= p.totalRounds ? "longBreak" : "shortBreak") : "focus";
    const nextRound = p.phase === "focus" ? p.round : p.round >= p.totalRounds ? 1 : p.round + 1;
    set({
      pomodoro: {
        ...p,
        phase: nextPhase,
        round: nextRound,
        running: false,
        remainingMs: phaseDurationMs(p, nextPhase),
        endsAt: null,
        startedAt: null,
      },
    });
    save(get());
  },
  resetPomodoro() {
    const p = get().pomodoro;
    set({ pomodoro: { ...p, running: false, remainingMs: phaseDurationMs(p, p.phase), endsAt: null, startedAt: null } });
    save(get());
  },
  setPomodoroDurations(focusMin, shortBreakMin, longBreakMin) {
    const p = get().pomodoro;
    const next = { ...p, focusMin, shortBreakMin, longBreakMin };
    if (!next.running) next.remainingMs = phaseDurationMs(next, next.phase);
    set({ pomodoro: next });
    save(get());
  },
  toggleTimer() {
    const t = get().timer;
    const now = Date.now();
    if (t.running) {
      set({ timer: { ...t, running: false, remainingMs: Math.max(0, (t.endsAt ?? now) - now), endsAt: null } });
    } else {
      const rem = t.remainingMs > 0 ? t.remainingMs : t.durationMs;
      set({ timer: { ...t, running: true, remainingMs: rem, endsAt: now + rem } });
    }
    save(get());
  },
  resetTimer() {
    const t = get().timer;
    set({ timer: { ...t, running: false, remainingMs: t.durationMs, endsAt: null } });
    save(get());
  },
  setTimerDuration(ms) {
    const clamped = Math.max(1000, ms);
    const t = get().timer;
    set({ timer: { ...t, running: false, durationMs: clamped, remainingMs: clamped, endsAt: null } });
    save(get());
  },
  addTimerPreset(ms) {
    const clamped = Math.max(1000, ms);
    const t = get().timer;
    const presetsMs = t.presetsMs.includes(clamped) ? t.presetsMs : [...t.presetsMs, clamped].slice(-6);
    set({ timer: { ...t, presetsMs } });
    save(get());
  },
  toggleStopwatch() {
    const sw = get().stopwatch;
    const now = Date.now();
    if (sw.running) {
      const elapsed = sw.elapsedMs + (sw.startedAt ? now - sw.startedAt : 0);
      set({ stopwatch: { ...sw, running: false, elapsedMs: elapsed, startedAt: null } });
    } else {
      set({ stopwatch: { ...sw, running: true, startedAt: now } });
    }
    save(get());
  },
  lapStopwatch() {
    const sw = get().stopwatch;
    const now = Date.now();
    const totalMs = sw.elapsedMs + (sw.running && sw.startedAt ? now - sw.startedAt : 0);
    const prevTotal = sw.laps[0]?.totalMs ?? 0;
    const lapMs = Math.max(0, totalMs - prevTotal);
    set({
      stopwatch: {
        ...sw,
        laps: [{ index: sw.laps.length + 1, lapMs, totalMs }, ...sw.laps],
      },
    });
    save(get());
  },
  resetStopwatch() {
    set({ stopwatch: { running: false, elapsedMs: 0, startedAt: null, laps: [] } });
    save(get());
  },
}));

export async function syncTimers(): Promise<void> {
  await useTimers.getState().load();
  // Rings even when no timer tile is on screen, such as one inside a closed folder.
  if (windowLabel() === "dock") setInterval(() => useTimers.getState().tick(), 1000);
  listen<string>("store-changed", (name) => {
    if (name === STORE.timers) void useTimers.getState().load();
  });
}
