import { useState } from "react";
import { useSeen } from "../../core/seen";
import { invoke } from "../../core/tauri";
import { Section } from "./controls";
import { SCHEMA, type PageDef } from "./schema";
import "../picker/picker.css";
import "./settings.css";

function newKeysOf(page: PageDef): string[] {
  return page.groups.flatMap((g) => g.rows).filter((r) => r.isNew).map((r) => r.key);
}

export function SettingsWindow() {
  const [pageId, setPageId] = useState(SCHEMA[0].id);
  const seenSettings = useSeen((s) => s.settings);
  const page = SCHEMA.find((p) => p.id === pageId) ?? SCHEMA[0];

  const selectPage = (nextId: string) => {
    const keys = newKeysOf(page);
    if (keys.length > 0) useSeen.getState().markSettings(keys);
    setPageId(nextId);
  };

  return (
    <div className="picker settings">
      <aside className="side" data-tauri-drag-region>
        <h1 className="settings__app" data-tauri-drag-region>
          Settings
        </h1>
        {SCHEMA.map((p) => {
          const hasNew = newKeysOf(p).some((k) => !seenSettings.includes(k));
          return (
            <button key={p.id} type="button" className={p.id === page.id ? "side__row side__row--on" : "side__row"} onClick={() => selectPage(p.id)}>
              {p.title}
              {hasNew && <span className="side__new" aria-hidden="true" />}
            </button>
          );
        })}
      </aside>
      <main className="picker__main">
        <header className="picker__head" data-tauri-drag-region>
          <h2 className="picker__title">{page.title}</h2>
          <button type="button" className="card__close picker__close" aria-label="Close" onClick={() => invoke("close_window", { kind: "settings" }).catch(() => {})}>
            <svg viewBox="0 0 12 12" aria-hidden="true">
              <path d="M2.500 2.500l7 7m0-7l-7 7" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
        </header>
        <div className="picker__scroll settings__pane">
          {page.groups.map((group, i) => (
            <Section key={group.title ?? i} section={group} />
          ))}
        </div>
      </main>
    </div>
  );
}
