import { create } from "zustand";
import { STORE } from "./names";
import { invoke, listen } from "./tauri";

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
  dueDate?: string;
  dueTime?: string;
  reminded?: boolean;
  source?: "local" | "github-review";
  url?: string;
  createdAt: number;
}

interface TodosStore {
  items: TodoItem[];
  load(): Promise<void>;
  addTodo(text: string, dueDate?: string, dueTime?: string): void;
  toggleTodo(id: string): void;
  removeTodo(id: string): void;
  updateTodo(id: string, patch: Partial<Pick<TodoItem, "text" | "dueDate" | "dueTime">>): void;
  clearCompleted(): void;
  markReminded(id: string): void;
  upsertGithubReviews(reviews: { id: string; text: string; url: string }[]): void;
}

function save(items: TodoItem[]) {
  invoke("store_save", { name: STORE.todos, value: items }).catch(() => {});
}

export const useTodos = create<TodosStore>((set, get) => ({
  items: [],
  async load() {
    const saved = (await invoke<TodoItem[] | null>("store_load", { name: STORE.todos }).catch(() => null)) ?? null;
    if (Array.isArray(saved)) set({ items: saved });
  },
  addTodo(text, dueDate, dueTime) {
    const trimmed = text.trim();
    if (!trimmed) return;
    const item: TodoItem = {
      id: `todo-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      done: false,
      dueDate: dueDate || undefined,
      dueTime: dueTime || undefined,
      source: "local",
      createdAt: Date.now(),
    };
    const items = [item, ...get().items];
    set({ items });
    save(items);
  },
  toggleTodo(id) {
    const items = get().items.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
    set({ items });
    save(items);
  },
  removeTodo(id) {
    const items = get().items.filter((t) => t.id !== id);
    set({ items });
    save(items);
  },
  updateTodo(id, patch) {
    const items = get().items.map((t) => (t.id === id ? { ...t, ...patch } : t));
    set({ items });
    save(items);
  },
  clearCompleted() {
    const items = get().items.filter((t) => !t.done);
    set({ items });
    save(items);
  },
  markReminded(id) {
    const items = get().items.map((t) => (t.id === id ? { ...t, reminded: true } : t));
    set({ items });
    save(items);
  },
  upsertGithubReviews(reviews) {
    const cur = get().items;
    const seen = new Set(cur.map((t) => t.id));
    const additions: TodoItem[] = [];
    for (const r of reviews) {
      const id = `gh-pr-${r.id}`;
      if (seen.has(id)) continue;
      seen.add(id);
      additions.push({
        id,
        text: r.text,
        done: false,
        source: "github-review",
        url: r.url,
        createdAt: Date.now(),
      });
    }
    if (additions.length === 0) return;
    const items = [...additions, ...cur];
    set({ items });
    save(items);
  },
}));

export async function syncTodos(): Promise<void> {
  await useTodos.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.todos) void useTodos.getState().load();
  });
}
