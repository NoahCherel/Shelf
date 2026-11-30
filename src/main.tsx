import { createRoot } from "react-dom/client";
import type { ComponentType } from "react";
import "./design";
import { syncLayout } from "./core/layout";
import { followLook } from "./core/look";
import { syncSeen } from "./core/seen";
import { syncNotes } from "./core/notes";
import { syncSettings } from "./core/settings";
import { syncSubscriptions } from "./core/subscriptions";
import { syncTimers } from "./core/timers";
import { syncTodos } from "./core/todos";
import { syncCalendar } from "./providers/calendar";

const PICKER_T = 62;

type View = () => Promise<ComponentType>;

// Each window only loads the code for its own view.
const views: Record<string, View> = {
  dock: () => import("./windows/dock/DockWindow").then((m) => m.DockWindow),
  card: () => {
    syncLayout();
    return import("./windows/card/CardWindow").then((m) => m.CardWindow);
  },
  preview: () => import("./windows/preview/PreviewWindow").then((m) => m.PreviewWindow),
  toast: () => import("./windows/toast/ToastWindow").then((m) => m.ToastWindow),
  picker: () => {
    syncLayout();
    return import("./windows/picker/PickerWindow").then((m) => m.PickerWindow);
  },
  settings: () => import("./windows/settings/SettingsWindow").then((m) => m.SettingsWindow),
  gallery: () => import("./windows/gallery/Gallery").then((m) => m.Gallery),
  bench: () => import("./windows/bench/BenchWindow").then((m) => m.BenchWindow),
};

const name = new URLSearchParams(location.search).get("w") ?? "dock";

// The browser's own menu has no place in an app, except where text can be edited.
document.addEventListener("contextmenu", (e) => {
  if (!(e.target as HTMLElement).closest("input, textarea")) e.preventDefault();
});

// The bench's stand-in backend and stopped clock have to be in place before anything else runs.
const ready = name === "bench" ? import("./windows/bench/prepare").then((m) => m.prepareBench()) : Promise.resolve();

// Settings first: providers need them, and the first paint should already be right.
ready
  .then(syncSettings)
  .then(() => {
    void syncSeen();
    void syncTimers();
    void syncNotes();
    void syncTodos();
    void syncCalendar();
    void syncSubscriptions();
    // The picker's tiles stay one size whatever size the dock is.
    followLook(name === "picker" ? PICKER_T : undefined);
    return (views[name] ?? views.dock)();
  })
  .then((View) => {
    createRoot(document.getElementById("root")!).render(<View />);
  });
