import type { SubscriptionItem } from "../../core/subscriptions";
import type { TodoItem } from "../../core/todos";
import type { CalendarEvent } from "../../providers/calendar";

export type UnifiedKind = "event" | "all-day" | "renewal" | "payout" | "due" | "reset";

export interface UnifiedEntry {
  id: string;
  date: string; // YYYY-MM-DD
  kind: UnifiedKind;
  title: string;
  timeLabel?: string;
  source?: string;
}

export function dateKeyOf(ms: number): string {
  const d = new Date(ms);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function collectUnifiedEntries(input: {
  events?: CalendarEvent[];
  subscriptions?: SubscriptionItem[];
  todos?: TodoItem[];
  aiResets?: { label: string; resetsAtMs: number }[];
  payouts?: { label: string; date: string }[];
}): Map<string, UnifiedEntry[]> {
  const map = new Map<string, UnifiedEntry[]>();
  const push = (entry: UnifiedEntry) => {
    map.set(entry.date, [...(map.get(entry.date) ?? []), entry]);
  };

  for (const ev of input.events ?? []) {
    const time = ev.allDay
      ? "All day"
      : new Date(ev.startMs).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
    push({
      id: ev.uid,
      date: dateKeyOf(ev.startMs),
      kind: ev.allDay ? "all-day" : "event",
      title: ev.title,
      timeLabel: time,
      source: ev.source,
    });
  }

  for (const sub of input.subscriptions ?? []) {
    push({
      id: `sub-${sub.id}`,
      date: sub.nextRenewalDate,
      kind: "renewal",
      title: `${sub.name} (${sub.amount} ${sub.currency})`,
      timeLabel: "Renewal",
    });
  }

  for (const todo of input.todos ?? []) {
    if (!todo.done && todo.dueDate) {
      push({
        id: `todo-${todo.id}`,
        date: todo.dueDate,
        kind: "due",
        title: todo.text,
        timeLabel: todo.dueTime || "Due",
      });
    }
  }

  for (const reset of input.aiResets ?? []) {
    push({
      id: `reset-${reset.label}-${reset.resetsAtMs}`,
      date: dateKeyOf(reset.resetsAtMs),
      kind: "reset",
      title: reset.label,
      timeLabel: new Date(reset.resetsAtMs).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
    });
  }

  for (const p of input.payouts ?? []) {
    push({
      id: `payout-${p.date}-${p.label}`,
      date: p.date,
      kind: "payout",
      title: p.label,
      timeLabel: "Payout",
    });
  }

  return map;
}
