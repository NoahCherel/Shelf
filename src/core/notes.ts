import { create } from "zustand";
import { STORE } from "./names";
import { invoke, listen } from "./tauri";

export interface NoteItem {
  id: string;
  title: string;
  body: string;
  updatedAt: number;
}

interface NotesData {
  notes: NoteItem[];
  activeId: string | null;
}

interface NotesStore extends NotesData {
  load(): Promise<void>;
  createNote(): void;
  updateNote(id: string, patch: Partial<Pick<NoteItem, "title" | "body">>): void;
  deleteNote(id: string): void;
  selectNote(id: string): void;
}

function defaultNotes(): NotesData {
  const first: NoteItem = {
    id: "welcome",
    title: "Quick Note",
    body: "Jot down ideas, snippets, or reminders right from the dock.",
    updatedAt: Date.now(),
  };
  return { notes: [first], activeId: first.id };
}

function save(data: NotesData) {
  invoke("store_save", { name: STORE.notes, value: data }).catch(() => {});
}

export const useNotes = create<NotesStore>((set, get) => ({
  ...defaultNotes(),
  async load() {
    const saved = (await invoke<Partial<NotesData> | null>("store_load", { name: STORE.notes }).catch(() => null)) ?? null;
    if (!saved || !Array.isArray(saved.notes) || saved.notes.length === 0) return;
    set({
      notes: saved.notes,
      activeId: typeof saved.activeId === "string" ? saved.activeId : saved.notes[0].id,
    });
  },
  createNote() {
    const id = `note-${Date.now()}`;
    const item: NoteItem = { id, title: "Untitled", body: "", updatedAt: Date.now() };
    const next = { notes: [item, ...get().notes], activeId: id };
    set(next);
    save(next);
  },
  updateNote(id, patch) {
    const now = Date.now();
    const notes = get().notes.map((n) => (n.id === id ? { ...n, ...patch, updatedAt: now } : n));
    const next = { notes, activeId: get().activeId };
    set(next);
    save(next);
  },
  deleteNote(id) {
    const remaining = get().notes.filter((n) => n.id !== id);
    const nextNotes = remaining.length > 0 ? remaining : defaultNotes().notes;
    const nextActive = get().activeId === id ? nextNotes[0].id : get().activeId;
    const next = { notes: nextNotes, activeId: nextActive };
    set(next);
    save(next);
  },
  selectNote(id) {
    const next = { notes: get().notes, activeId: id };
    set(next);
    save(next);
  },
}));

export async function syncNotes(): Promise<void> {
  await useNotes.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.notes) void useNotes.getState().load();
  });
}
