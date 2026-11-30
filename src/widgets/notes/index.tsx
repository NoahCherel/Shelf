import { useNotes } from "../../core/notes";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./notes.css";

function NotesTile({ preview }: TileProps<null>) {
  const notes = useNotes((s) => s.notes);
  const activeId = useNotes((s) => s.activeId);
  const active = preview
    ? { title: "Quick Note", body: "Jot down ideas, snippets, or reminders right from the dock." }
    : (notes.find((n) => n.id === activeId) ?? notes[0]);

  return (
    <Tile width={3.57} className="notes-tile">
      <span className="notes-tile__icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none">
          <rect x="4" y="3" width="16" height="18" rx="3" fill="var(--surface)" stroke="var(--hairline)" strokeWidth="1.5" />
          <path d="M4 6a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v2H4V6Z" fill="#ffd60a" />
          <path d="M7.5 12h9M7.5 15.5h6" stroke="var(--muted)" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      </span>
      <div className="notes-tile__content">
        <span className="notes-tile__title">{active?.title || "Quick Note"}</span>
        <span className="notes-tile__preview">{active?.body || "Click to write a note"}</span>
      </div>
    </Tile>
  );
}

function NotesCard() {
  const notes = useNotes((s) => s.notes);
  const activeId = useNotes((s) => s.activeId);
  const createNote = useNotes((s) => s.createNote);
  const updateNote = useNotes((s) => s.updateNote);
  const deleteNote = useNotes((s) => s.deleteNote);
  const selectNote = useNotes((s) => s.selectNote);

  const active = notes.find((n) => n.id === activeId) ?? notes[0];

  return (
    <Card title="Notes" action={{ label: "+ New", onClick: createNote }}>
      <div className="notes-card">
        <div className="notes-card__tabs">
          {notes.map((n) => (
            <button
              key={n.id}
              type="button"
              className={n.id === active?.id ? "notes-card__tab notes-card__tab--on" : "notes-card__tab"}
              onClick={() => selectNote(n.id)}
            >
              {n.title || "Untitled"}
            </button>
          ))}
        </div>
        {active && (
          <div className="notes-card__editor">
            <div className="notes-card__head">
              <input
                className="notes-card__title"
                aria-label="Note title"
                value={active.title}
                onChange={(e) => updateNote(active.id, { title: e.target.value })}
              />
              <button type="button" className="notes-card__del" aria-label="Delete note" onClick={() => deleteNote(active.id)}>
                Delete
              </button>
            </div>
            <textarea
              className="notes-card__body"
              aria-label="Note body"
              rows={6}
              value={active.body}
              placeholder="Write something…"
              onChange={(e) => updateNote(active.id, { body: e.target.value })}
            />
          </div>
        )}
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "notes",
  name: "Notes",
  description: "Quick local notepad on the dock.",
  category: "productivity",
  width: 3.57,
  cardWidth: 360,
  isNew: true,
  sample: null,
  Tile: NotesTile,
  Card: NotesCard,
});
