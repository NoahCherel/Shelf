import { useTimers } from "../../core/timers";
import { useProvider } from "../../core/useProvider";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { dateParts } from "../../providers/clock";
import { calendarProvider, SAMPLE_EVENTS, type CalendarEvent } from "../../providers/calendar";
import { formatDuration, SAMPLE_SCREENTIME, screentimeProvider } from "../../providers/screentime";
import { CalendarCard } from "../calendar";
import { dateKeyOf } from "../_shared/unifiedCalendar";
import "./day-timeline.css";

function DayTimelineTile({ data, preview }: TileProps<CalendarEvent[]>) {
  const now = new Date();
  const d = dateParts(now.getTime());
  const pomo = useTimers((s) => s.pomodoro.completedToday);
  const rounds = preview ? 4 : pomo.date === dateKeyOf(now.getTime()) ? pomo.count : 0;
  const st = useProvider(preview ? undefined : screentimeProvider);
  const stSecs = preview ? SAMPLE_SCREENTIME.totalSecs : (st.data?.totalSecs ?? 0);
  const events = (data ?? (preview ? SAMPLE_EVENTS : [])).filter((e) => dateKeyOf(e.startMs) === dateKeyOf(now.getTime()));

  const minHour = 6;
  const maxHour = 23;
  const span = maxHour - minHour;
  const curHour = now.getHours() + now.getMinutes() / 60;
  const nowPct = Math.min(100, Math.max(0, ((curHour - minHour) / span) * 100));

  return (
    <Tile width={5.21} className="dt-tile">
      <div className="dt-tile__head">
        <span className="dt-tile__date">
          {d.weekdayShort} {d.day} {d.month}
        </span>
        <span className="dt-tile__summary">
          {stSecs > 0 ? `${formatDuration(stSecs)} · ` : ""}
          {rounds} rounds · {events.length} events
        </span>
      </div>
      <div className="dt-tile__bar">
        {Array.from({ length: span }, (_, i) => (
          <span key={i} className="dt-tile__hour" />
        ))}
        {events.map((ev) => {
          const evD = new Date(ev.startMs);
          const h = evD.getHours() + evD.getMinutes() / 60;
          const left = Math.min(96, Math.max(0, ((h - minHour) / span) * 100));
          return <span key={ev.uid} className="dt-tile__event" style={{ left: `${left}%` }} title={ev.title} />;
        })}
        <span className="dt-tile__now" style={{ left: `${nowPct}%` }} />
      </div>
    </Tile>
  );
}

export default defineWidget<CalendarEvent[]>({
  id: "day-timeline",
  name: "Day Timeline",
  description: "Visual timeline of today's focus rounds, events, and current time.",
  category: "productivity",
  width: 5.21,
  cardWidth: 420,
  isNew: true,
  sample: SAMPLE_EVENTS,
  Tile: DayTimelineTile,
  Card: CalendarCard,
  provider: calendarProvider,
});
