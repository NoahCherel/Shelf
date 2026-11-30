import { create } from "zustand";
import { STORE } from "./names";
import { invoke, listen } from "./tauri";

export interface SubscriptionItem {
  id: string;
  name: string;
  amount: number;
  currency: string;
  cycle: "monthly" | "yearly";
  nextRenewalDate: string; // YYYY-MM-DD
  lastRemindedDate?: string;
}

interface SubscriptionsStore {
  items: SubscriptionItem[];
  load(): Promise<void>;
  add(sub: Omit<SubscriptionItem, "id">): void;
  remove(id: string): void;
  markReminded(id: string, date: string): void;
}

function save(items: SubscriptionItem[]) {
  invoke("store_save", { name: STORE.subscriptions, value: items }).catch(() => {});
}

export function dueRenewals(items: SubscriptionItem[], now = new Date(), daysAhead = 3): SubscriptionItem[] {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const limit = start + daysAhead * 86_400_000;
  return items.filter((sub) => {
    if (sub.lastRemindedDate === sub.nextRenewalDate) return false;
    const t = new Date(`${sub.nextRenewalDate}T12:00`).getTime();
    return Number.isFinite(t) && t >= start && t <= limit;
  });
}

export const useSubscriptions = create<SubscriptionsStore>((set, get) => ({
  items: [],
  async load() {
    const saved = (await invoke<SubscriptionItem[] | null>("store_load", { name: STORE.subscriptions }).catch(() => null)) ?? null;
    if (Array.isArray(saved)) set({ items: saved });
  },
  add(sub) {
    const item: SubscriptionItem = { ...sub, id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` };
    const items = [...get().items, item];
    set({ items });
    save(items);
  },
  remove(id) {
    const items = get().items.filter((s) => s.id !== id);
    set({ items });
    save(items);
  },
  markReminded(id, date) {
    const items = get().items.map((s) => (s.id === id ? { ...s, lastRemindedDate: date } : s));
    set({ items });
    save(items);
  },
}));

export async function syncSubscriptions(): Promise<void> {
  await useSubscriptions.getState().load();
  listen<string>("store-changed", (name) => {
    if (name === STORE.subscriptions) void useSubscriptions.getState().load();
  });
}
