import { useState, type FormEvent } from "react";
import { invoke } from "../../core/tauri";
import { useTodos } from "../../core/todos";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Ring } from "../../design/parts/Ring";
import { Tile } from "../../design/parts/Tile";
import "./todos.css";

function TodosTile({ preview }: TileProps<null>) {
  const items = useTodos((s) => s.items);
  const toggleTodo = useTodos((s) => s.toggleTodo);
  const open = preview
    ? [
        { id: "s1", text: "Review PR #42", done: false, createdAt: 1 },
        { id: "s2", text: "Ship release notes", done: false, createdAt: 2 },
      ]
    : items.filter((t) => !t.done);
  const doneCount = preview ? 3 : items.filter((t) => t.done).length;
  const total = open.length + doneCount;
  const pct = total > 0 ? Math.round((doneCount / total) * 100) : 100;
  const next = open[0];

  return (
    <Tile width={3.57} className="todos-tile">
      <Ring percent={pct} size={0.74} color="var(--accent)">
        <span className="todos-tile__count">{open.length}</span>
      </Ring>
      <div className="todos-tile__body">
        {next ? (
          <div className="todos-tile__next" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="todos-tile__check"
              aria-label={`Complete ${next.text}`}
              onClick={() => !preview && toggleTodo(next.id)}
            />
            <span className="todos-tile__text">{next.text}</span>
          </div>
        ) : (
          <span className="todos-tile__empty">All done</span>
        )}
      </div>
    </Tile>
  );
}

function TodosCard() {
  const items = useTodos((s) => s.items);
  const addTodo = useTodos((s) => s.addTodo);
  const toggleTodo = useTodos((s) => s.toggleTodo);
  const removeTodo = useTodos((s) => s.removeTodo);
  const clearCompleted = useTodos((s) => s.clearCompleted);

  const [text, setText] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [dueTime, setDueTime] = useState("");

  const open = items.filter((t) => !t.done);
  const done = items.filter((t) => t.done);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    addTodo(text, dueDate || undefined, dueTime || undefined);
    setText("");
    setDueDate("");
    setDueTime("");
  };

  return (
    <Card
      title="Todos"
      pill={`${open.length} open`}
      footer="Press Alt+T anytime"
      action={done.length > 0 ? { label: "Clear done", onClick: clearCompleted } : undefined}
    >
      <form onSubmit={submit} className="todos-card__form">
        <input
          className="todos-card__input"
          aria-label="New task"
          placeholder="Add a task…"
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
        <div className="todos-card__due-row">
          <input type="date" className="todos-card__due" aria-label="Due date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          <input type="time" className="todos-card__due" aria-label="Due time" value={dueTime} onChange={(e) => setDueTime(e.target.value)} />
          <button type="submit" className="todos-card__add">
            Add
          </button>
        </div>
      </form>

      <div className="todos-card__list">
        {open.length === 0 && <p className="todos-card__none">No open tasks.</p>}
        {open.map((t) => (
          <div key={t.id} className="todos-card__item">
            <button type="button" className="todos-tile__check" aria-label={`Complete ${t.text}`} onClick={() => toggleTodo(t.id)} />
            <div className="todos-card__info">
              <span className="todos-card__text">{t.text}</span>
              {(t.dueDate || t.source === "github-review") && (
                <span className="todos-card__meta">
                  {t.dueDate ? `${t.dueDate}${t.dueTime ? ` ${t.dueTime}` : ""}` : ""}
                  {t.url && (
                    <button
                      type="button"
                      className="todos-card__link"
                      onClick={() => void invoke("search_open", { target: t.url }).catch(() => {})}
                    >
                      Open PR
                    </button>
                  )}
                </span>
              )}
            </div>
            <button type="button" className="todos-card__del" aria-label={`Delete ${t.text}`} onClick={() => removeTodo(t.id)}>
              ×
            </button>
          </div>
        ))}
        {done.map((t) => (
          <div key={t.id} className="todos-card__item todos-card__item--done">
            <button
              type="button"
              className="todos-tile__check todos-tile__check--done"
              aria-label={`Reopen ${t.text}`}
              onClick={() => toggleTodo(t.id)}
            />
            <div className="todos-card__info">
              <span className="todos-card__text">{t.text}</span>
            </div>
            <button type="button" className="todos-card__del" aria-label={`Delete ${t.text}`} onClick={() => removeTodo(t.id)}>
              ×
            </button>
          </div>
        ))}
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "todos",
  name: "Todos",
  description: "Local task list with due reminders, Alt+T shortcut, and GitHub review sync.",
  category: "productivity",
  width: 3.57,
  cardWidth: 340,
  isNew: true,
  sample: null,
  Tile: TodosTile,
  Card: TodosCard,
});
