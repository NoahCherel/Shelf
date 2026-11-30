import { useEffect, useState } from "react";
import { invoke } from "../../core/tauri";
import { useTimers } from "../../core/timers";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import "./commands.css";

interface AppEntry {
  id: string;
  name: string;
}

export interface CommandAction {
  id: string;
  label: string;
  keywords: string;
  tag: string;
  run: () => Promise<void> | void;
}

export const BUILTIN_COMMANDS: CommandAction[] = [
  {
    id: "show-desktop",
    label: "Show Desktop",
    keywords: "desktop minimize hide windows",
    tag: "Action",
    run: () => void invoke("show_desktop").catch(() => {}),
  },
  {
    id: "empty-bin",
    label: "Empty Recycle Bin",
    keywords: "trash recycle bin empty clear",
    tag: "Action",
    run: () => void invoke("recycle_empty").catch(() => {}),
  },
  {
    id: "toggle-theme",
    label: "Toggle Dark / Light Theme",
    keywords: "theme dark light mode",
    tag: "System",
    run: async () => {
      const cur = await invoke<{ dark: boolean }>("windows_theme_get").catch(() => ({ dark: true }));
      await invoke("windows_theme_set", { dark: !cur.dark }).catch(() => {});
    },
  },
  {
    id: "start-pomodoro",
    label: "Start Pomodoro Focus",
    keywords: "pomodoro focus timer work",
    tag: "Timer",
    run: () => useTimers.getState().togglePomodoro(),
  },
  {
    id: "capture-screen",
    label: "Capture Full Screen",
    keywords: "screenshot capture screen",
    tag: "Capture",
    run: () => void invoke("screenshot_capture", { mode: "screen" }).catch(() => {}),
  },
  {
    id: "open-settings",
    label: "Open Shelf Settings",
    keywords: "settings preferences config",
    tag: "Shelf",
    run: () => void invoke("open_window", { name: "settings" }).catch(() => {}),
  },
];

export function CommandsTile() {
  return (
    <Tile width={3.78} className="cmd-tile">
      <span className="cmd-tile__prompt" aria-hidden="true">
        &gt;_
      </span>
      <span className="cmd-tile__text">Run a command</span>
    </Tile>
  );
}

export function CommandsCard(_props: TileProps<null>) {
  const [query, setQuery] = useState("");
  const [apps, setApps] = useState<AppEntry[]>([]);
  const closeCard = () => void invoke("close_card").catch(() => {});

  useEffect(() => {
    void invoke<AppEntry[]>("search_apps")
      .then((res) => {
        if (Array.isArray(res)) setApps(res);
      })
      .catch(() => {});
  }, []);

  const q = query.trim().toLowerCase();
  const actions: CommandAction[] = [
    ...BUILTIN_COMMANDS,
    ...apps.map((a) => ({
      id: a.id,
      label: a.name,
      keywords: a.name.toLowerCase(),
      tag: "App",
      run: () => void invoke("search_open", { id: a.id }).catch(() => {}),
    })),
  ];

  const matched = q
    ? actions.filter((a) => a.label.toLowerCase().includes(q) || a.keywords.includes(q)).slice(0, 10)
    : BUILTIN_COMMANDS;

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const first = matched[0];
    if (!first) return;
    await first.run();
    closeCard();
  };

  return (
    <Card title="Commands">
      <div className="cmd-card">
        <form onSubmit={onSubmit}>
          <input
            className="cmd-card__input"
            placeholder="Type a word to launch an app or action…"
            aria-label="Run command"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </form>
        <div className="cmd-card__list">
          {matched.map((cmd) => (
            <button
              key={cmd.id}
              type="button"
              className="cmd-card__item"
              onClick={async () => {
                await cmd.run();
                closeCard();
              }}
            >
              <span>{cmd.label}</span>
              <span className="cmd-card__tag">{cmd.tag}</span>
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<null>({
  id: "commands",
  name: "Commands",
  description: "Type a word to launch an app or run a quick system action.",
  category: "apps-files",
  width: 3.78,
  cardWidth: 340,
  isNew: true,
  sample: null,
  Tile: CommandsTile,
  Card: CommandsCard,
});
