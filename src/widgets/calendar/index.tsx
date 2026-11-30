import { useMemo, useState, type FormEvent } from "react";
import { useSettings } from "../../core/settings";
import { useSubscriptions } from "../../core/subscriptions";
import { useTodos } from "../../core/todos";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { buildMonth, dateParts } from "../../providers/clock";
import { calendarProvider, SAMPLE_EVENTS, useLocalEvents, type CalendarEvent } from "../../providers/calendar";
import { collectUnifiedEntries, dateKeyOf, type UnifiedKind } from "../_shared/unifiedCalendar";
import "./calendar.css";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];

const LEGEND: { kind: UnifiedKind; label: string; color: string }[] = [
  { kind: "event", label: "Events", color: "var(--accent)" },
  { kind: "all-day", label: "All day", color: "var(--good)" },
  { kind: "renewal", label: "Renewals", color: "#ff9f0a" },
  { kind: "payout", label: "Payouts", color: "#635aff" },
  { kind: "due", label: "Due dates", color: "#ff375f" },
  { kind: "reset", label: "Limit resets", color: "#bf5af2" },
];

function relativeLabel(startMs: number, nowMs: number): string {
  const diffMin = Math.round((startMs - nowMs) / 60_000);
  const time = new Date(startMs).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  if (diffMin <= 0) return `${time} · now`;
  if (diffMin < 60) return `${time} · in ${diffMin} min`;
  const h = Math.floor(diffMin / 60);
  if (h < 24) return `${time} · in ${h}h`;
  // Past a day, "in 600h" means nothing: the day says it better.
  return `${new Date(startMs).toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" })} · ${time}`;
}

function CalendarTile({ data, preview }: TileProps<CalendarEvent[]>) {
  const now = Date.now();
  const d = dateParts(now);
  const events = data ?? (preview ? SAMPLE_EVENTS : []);
  const next = events.find((e) => e.endMs > now);

  return (
    <Tile width={3.99} className="cal-tile">
      <div className="cal-tile__date">
        <span className="cal-tile__wd">{d.weekdayShort.toUpperCase()}</span>
        <span className="cal-tile__day">{d.day}</span>
      </div>
      <div className="cal-tile__info">
        {next ? (
          <>
            <span className="cal-tile__title">{next.title}</span>
            <span className="cal-tile__when">{next.allDay ? "All day" : relativeLabel(next.startMs, now)}</span>
          </>
        ) : (
          <>
            <span className="cal-tile__title cal-tile__title--empty">No upcoming events</span>
            <span className="cal-tile__when">Click to plan your day</span>
          </>
        )}
      </div>
    </Tile>
  );
}

export function CalendarCard({ data }: TileProps<CalendarEvent[]>) {
  const now = useMemo(() => new Date(), []);
  const [cursor, setCursor] = useState(() => new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedDate, setSelectedDate] = useState(() => dateKeyOf(now.getTime()));
  const [drawer, setDrawer] = useState<"none" | "feeds" | "subs">("none");
  const [newTitle, setNewTitle] = useState("");
  const [newTime, setNewTime] = useState("");
  const [newFeed, setNewFeed] = useState("");
  const [subName, setSubName] = useState("");
  const [subAmt, setSubAmt] = useState("15");
  const [subDate, setSubDate] = useState(() => dateKeyOf(now.getTime()));

  const icalUrls = useSettings((s) => s.calendar.icalUrls);
  const updateSettings = useSettings((s) => s.update);
  const addLocal = useLocalEvents((s) => s.addEvent);
  const removeLocal = useLocalEvents((s) => s.removeEvent);
  const subs = useSubscriptions((s) => s.items);
  const addSub = useSubscriptions((s) => s.add);
  const removeSub = useSubscriptions((s) => s.remove);
  const todos = useTodos((s) => s.items);

  const month = buildMonth(cursor);
  const entriesByDate = useMemo(
    () => collectUnifiedEntries({ events: data ?? [], subscriptions: subs, todos }),
    [data, subs, todos],
  );

  const selectedEntries = entriesByDate.get(selectedDate) ?? [];

  const submitEvent = (e: FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    addLocal(newTitle, selectedDate, newTime || undefined);
    setNewTitle("");
    setNewTime("");
  };

  const addFeed = (e: FormEvent) => {
    e.preventDefault();
    const u = newFeed.trim();
    if (!/^https?:\/\//i.test(u)) return;
    if (!icalUrls.includes(u)) updateSettings({ calendar: { icalUrls: [...icalUrls, u] } });
    setNewFeed("");
  };

  const submitSub = (e: FormEvent) => {
    e.preventDefault();
    if (!subName.trim() || !subDate) return;
    addSub({ name: subName.trim(), amount: Number(subAmt) || 0, currency: "USD", cycle: "monthly", nextRenewalDate: subDate });
    setSubName("");
  };

  return (
    <Card title={month.title}>
      <div className="cal-card">
        <div className="cal-card__nav">
          <button type="button" className="cal-card__nbtn" aria-label="Previous month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}>
            ‹
          </button>
          <button type="button" className="cal-card__nbtn" onClick={() => { setCursor(new Date(now.getFullYear(), now.getMonth(), 1)); setSelectedDate(dateKeyOf(now.getTime())); }}>
            Today
          </button>
          <button type="button" className="cal-card__nbtn" aria-label="Next month" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}>
            ›
          </button>
          <button type="button" className="cal-card__nbtn cal-card__nbtn--right" onClick={() => setDrawer(drawer === "feeds" ? "none" : "feeds")}>
            Calendars
          </button>
          <button type="button" className="cal-card__nbtn" onClick={() => setDrawer(drawer === "subs" ? "none" : "subs")}>
            Renewals
          </button>
        </div>

        <div className="cal-card__grid">
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="cal-card__wd">
              {w}
            </span>
          ))}
          {month.cells.map((day, i) => {
            if (day === null) return <span key={`b-${i}`} />;
            const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayEntries = entriesByDate.get(key) ?? [];
            const isSel = key === selectedDate;
            const isToday = key === dateKeyOf(now.getTime());
            return (
              <button
                key={key}
                type="button"
                className={`cal-card__cell ${isSel ? "cal-card__cell--sel" : ""} ${isToday ? "cal-card__cell--today" : ""}`}
                onClick={() => setSelectedDate(key)}
              >
                <span>{day}</span>
                {dayEntries.length > 0 && (
                  <span className="cal-card__dots">
                    {dayEntries.slice(0, 3).map((en) => (
                      <i key={en.id} className="cal-card__dot" style={{ background: LEGEND.find((l) => l.kind === en.kind)?.color }} />
                    ))}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <div className="cal-card__legend">
          {LEGEND.map((l) => (
            <span key={l.kind} className="cal-card__legitem">
              <i className="cal-card__dot" style={{ background: l.color }} />
              {l.label}
            </span>
          ))}
        </div>

        {drawer === "feeds" && (
          <div className="cal-card__drawer">
            <form onSubmit={addFeed} className="cal-card__add">
              <input className="cal-card__input" placeholder="Paste iCal URL (https://…)" value={newFeed} onChange={(e) => setNewFeed(e.target.value)} />
              <button type="submit" className="cal-card__btn">
                Add
              </button>
            </form>
            {icalUrls.map((u) => (
              <div key={u} className="cal-card__entry">
                <span className="cal-card__etitle">{u}</span>
                <button type="button" className="cal-card__del" onClick={() => updateSettings({ calendar: { icalUrls: icalUrls.filter((x) => x !== u) } })}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        {drawer === "subs" && (
          <div className="cal-card__drawer">
            <form onSubmit={submitSub} className="cal-card__add">
              <input className="cal-card__input" placeholder="Subscription" value={subName} onChange={(e) => setSubName(e.target.value)} />
              <input type="number" className="cal-card__num" value={subAmt} onChange={(e) => setSubAmt(e.target.value)} />
              <input type="date" className="cal-card__date" value={subDate} onChange={(e) => setSubDate(e.target.value)} />
              <button type="submit" className="cal-card__btn">
                Track
              </button>
            </form>
            {subs.map((s) => (
              <div key={s.id} className="cal-card__entry">
                <span className="cal-card__etitle">
                  {s.name} · {s.amount} {s.currency} ({s.nextRenewalDate})
                </span>
                <button type="button" className="cal-card__del" onClick={() => removeSub(s.id)}>
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div className="cal-card__agenda">
          {selectedEntries.length === 0 ? (
            <p className="cal-card__empty">Nothing scheduled for {selectedDate}.</p>
          ) : (
            selectedEntries.map((en) => (
              <div key={en.id} className="cal-card__entry">
                <i className="cal-card__dot" style={{ background: LEGEND.find((l) => l.kind === en.kind)?.color }} />
                <span className="cal-card__etime">{en.timeLabel}</span>
                <span className="cal-card__etitle">{en.title}</span>
                {en.source === "local" && (
                  <button type="button" className="cal-card__del" aria-label={`Delete ${en.title}`} onClick={() => removeLocal(en.id)}>
                    ×
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={submitEvent} className="cal-card__add">
          <input className="cal-card__input" aria-label="New event title" placeholder="Quick-add event…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
          <input type="time" className="cal-card__time" aria-label="Event time" value={newTime} onChange={(e) => setNewTime(e.target.value)} />
          <button type="submit" className="cal-card__btn">
            Add
          </button>
        </form>
      </div>
    </Card>
  );
}

export default defineWidget<CalendarEvent[]>({
  id: "calendar",
  name: "Calendar",
  description: "Unified calendar with iCal feeds, subscriptions, due dates, and quick-add.",
  category: "productivity",
  width: 3.99,
  cardWidth: 420,
  isNew: true,
  sample: SAMPLE_EVENTS,
  Tile: CalendarTile,
  Card: CalendarCard,
  provider: calendarProvider,
});
