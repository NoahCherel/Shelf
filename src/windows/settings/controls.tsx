import { saveStartImage, shrinkImage } from "../../core/startImage";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useSeen } from "../../core/seen";
import { appVersion, invoke, listen } from "../../core/tauri";
import { Switch } from "../../design/parts/Switch";
import { useSettings } from "../../core/settings";
import { httpGet } from "../../providers/http";
import { ACCENTS, readPath, writePath, type RowDef, type SectionDef } from "./schema";

export function isNewerVersion(latest: string, current: string): boolean {
  const parse = (v: string) => v.trim().replace(/^v/i, "").split("-")[0].split(".").map((n) => Number.parseInt(n, 10) || 0);
  const a = parse(latest);
  const b = parse(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const x = a[i] ?? 0;
    const y = b[i] ?? 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return false;
}

function useValue<V>(key: string): [V, (value: V) => void] {
  const value = useSettings(() => readPath(key)) as V;
  return [value, (next) => {
    useSeen.getState().markSetting(key);
    writePath(key, next);
  }];
}

function ToggleRow({ row }: { row: Extract<RowDef, { kind: "toggle" }> }) {
  const [saved, save] = useValue<boolean>(row.key);
  const [external, setExternal] = useState(false);
  const source = row.external;
  useEffect(() => {
    if (!source) return;
    const read = () => void source.read().then((on) => setExternal(Boolean(on)), () => {});
    read();
    // It may have changed outside Shelf meanwhile, as in Task Manager's Startup apps.
    window.addEventListener("focus", read);
    return () => window.removeEventListener("focus", read);
  }, [source]);
  if (source) {
    const flip = () => {
      const next = !external;
      setExternal(next);
      // Read back either way: if the write was refused, the switch must not keep saying it worked.
      source.write(next).catch(() => {}).then(() => source.read()).then((on) => setExternal(Boolean(on)), () => {});
    };
    return <Switch label={row.label} on={external} onFlip={flip} />;
  }
  const flip = () => {
    save(!saved);
    row.onChange?.(!saved as never);
  };
  return <Switch label={row.label} on={Boolean(saved)} onFlip={flip} />;
}

function SliderRow({ row }: { row: Extract<RowDef, { kind: "slider" }> }) {
  const [value, save] = useValue<number>(row.key);
  return (
    <div className="slider">
      <input type="range" aria-label={row.label} min={row.min} max={row.max} value={value} onChange={(e) => save(Number(e.target.value))} />
      <div className="slider__marks">
        {Object.entries(row.marks).map(([name, mark]) => (
          <button key={name} type="button" aria-label={name} className={value === mark ? "mark mark--on" : "mark"} onClick={() => save(mark)}>
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}

function ChoiceRow({ row }: { row: Extract<RowDef, { kind: "choice" }> }) {
  const [value, save] = useValue<string>(row.key);
  return (
    <div className="segments" role="radiogroup" aria-label={row.label}>
      {row.options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={value === option.value}
          className={value === option.value ? "segment segment--on" : "segment"}
          onClick={() => {
            save(option.value);
            row.onChange?.(option.value as never);
          }}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function TextRow({ row }: { row: Extract<RowDef, { kind: "text" }> }) {
  const [saved, save] = useValue<string>(row.key);
  const [draft, setDraft] = useState(saved ?? "");
  useEffect(() => setDraft(saved ?? ""), [saved]);
  const commit = () => {
    if (draft.trim() !== saved) save(draft.trim());
  };
  return (
    <input
      className="field"
      aria-label={row.label}
      placeholder={row.placeholder}
      spellCheck={false}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => e.key === "Enter" && commit()}
    />
  );
}

function AccentRow({ row }: { row: RowDef }) {
  const [value, save] = useValue<string | null>(row.key);
  const current = value ?? ACCENTS[0].color;
  const following = current === "album";
  // Following the cover is done by Rust, which only does it while asked to.
  const pick = (next: string) => {
    if (following !== (next === "album")) void invoke("album_accent_follow", { on: next === "album" }).catch(() => {});
    save(next);
  };
  // Only a colour of the owner's own shows on its swatch: not one of the nine, not the album's.
  const own = !following && !ACCENTS.some((a) => a.color === current) ? current : null;
  return (
    <div className="accents" role="radiogroup" aria-label={row.label}>
      {ACCENTS.map((accent) => (
        <button
          key={accent.name}
          type="button"
          role="radio"
          aria-label={accent.name}
          aria-checked={current === accent.color}
          className={current === accent.color ? "accent accent--on" : "accent"}
          style={{ background: accent.color }}
          onClick={() => pick(accent.color)}
        />
      ))}
      <button
        type="button"
        role="radio"
        aria-label="Album art"
        title="Follows the cover of what's playing"
        aria-checked={following}
        className={following ? "accent accent--album accent--on" : "accent accent--album"}
        onClick={() => pick("album")}
      />
      <label className="accent accent--own" title="Your own colour" style={{ background: own ?? undefined }}>
        <input type="color" aria-label="Your own colour" value={own ?? ACCENTS[0].color} onChange={(e) => pick(e.target.value)} />
      </label>
    </div>
  );
}

interface Screen {
  id: string;
  name: string;
  primary: boolean;
}

/** A drop-down list, shared by the rows that pick one of several things. */
function SelectField({ label, value, options, onPick }: { label: string; value: string; options: { value: string; label: string }[]; onPick: (value: string) => void }) {
  return (
    <select className="field" aria-label={label} value={value} onChange={(e) => onPick(e.target.value)}>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );
}

function SelectRow({ row }: { row: Extract<RowDef, { kind: "select" }> }) {
  const [value, save] = useValue<string>(row.key);
  return (
    <SelectField
      label={row.label}
      value={value}
      options={row.options}
      onPick={(next) => {
        save(next);
        row.onChange?.(next as never);
      }}
    />
  );
}

/** An hour of the day, kept as "HH:MM". Clearing the field keeps the last time. */
function TimeRow({ row }: { row: Extract<RowDef, { kind: "time" }> }) {
  const [value, save] = useValue<string>(row.key);
  return <input type="time" step={60} className="field" aria-label={row.label} value={value} onChange={(e) => /^\d\d:\d\d$/.test(e.target.value) && save(e.target.value)} />;
}

/** Windows' screens, read again whenever they change. */
function ScreenRow({ row }: { row: Extract<RowDef, { kind: "screen" }> }) {
  const [value, save] = useValue<string | null>(row.key);
  const [screens, setScreens] = useState<Screen[]>([]);
  useEffect(() => {
    const read = () => invoke<Screen[] | null>("displays_list").then((list) => setScreens(list ?? []), () => {});
    read();
    const off = listen("displays-changed", read);
    return () => void off.then((stop) => stop());
  }, []);
  const current = value ?? screens.find((s) => s.primary)?.id ?? "";
  // A chosen screen that's unplugged stays chosen, so the dock goes back when it returns.
  const away = value !== null && screens.length > 0 && !screens.some((s) => s.id === value);
  const options = screens.map((s) => ({ value: s.id, label: s.primary ? `${s.name} (main)` : s.name }));
  if (away) options.push({ value, label: "Unplugged screen" });
  return (
    <SelectField
      label={row.label}
      value={current}
      options={options}
      onPick={(next) => {
        save(next);
        row.onChange?.(next as never);
      }}
    />
  );
}

function VersionRow() {
  const [version, setVersion] = useState("");
  useEffect(() => {
    appVersion().then(setVersion, () => {});
  }, []);
  return <span className="version">{version}</span>;
}

function UpdateRow() {
  const dismissed = useSettings((s) => s.dismissedUpdate);
  const updateSettings = useSettings((s) => s.update);
  const [state, setState] = useState<{ kind: "idle" | "checking" | "latest" | "available" | "error"; tag?: string; url?: string; message?: string }>({
    kind: "idle",
  });

  const check = async () => {
    setState({ kind: "checking" });
    try {
      const current = (await appVersion()) || "0.1.0";
      const res = await httpGet({
        url: "https://api.github.com/repos/NoahCherel/Shelf/releases/latest",
        headers: { Accept: "application/vnd.github+json" },
      });
      if (res.status === 404) {
        setState({ kind: "latest" });
        return;
      }
      if (res.status >= 400) {
        setState({ kind: "error", message: `Could not check (${res.status}).` });
        return;
      }
      const data = JSON.parse(res.body) as { tag_name?: string; html_url?: string };
      const tag = data.tag_name ?? "";
      if (tag && isNewerVersion(tag, current)) {
        setState({ kind: "available", tag, url: data.html_url ?? "https://github.com/NoahCherel/Shelf/releases" });
      } else {
        setState({ kind: "latest" });
      }
    } catch (e) {
      const msg = typeof e === "object" && e && "message" in e ? String((e as { message: string }).message) : "Could not check for updates.";
      setState({ kind: "error", message: msg });
    }
  };

  return (
    <div className="update-row">
      {state.kind === "available" && state.tag ? (
        <>
          <span className="update-row__status">Update available: {state.tag}</span>
          <button type="button" className="field-button" onClick={() => void invoke("search_open", { target: state.url }).catch(() => {})}>
            Open release
          </button>
          <button type="button" className="field-button" onClick={() => updateSettings({ dismissedUpdate: state.tag ?? null })}>
            Dismiss
          </button>
        </>
      ) : (
        <>
          {state.kind === "latest" && <span className="update-row__status">Up to date</span>}
          {state.kind === "error" && <span className="update-row__status update-row__status--error">{state.message}</span>}
          {state.kind === "idle" && dismissed && (
            <span className="update-row__status">Update {dismissed} available</span>
          )}
          <button type="button" className="field-button" disabled={state.kind === "checking"} onClick={() => void check()}>
            {state.kind === "checking" ? "Checking…" : "Check for updates"}
          </button>
        </>
      )}
    </div>
  );
}

function FeedbackRow() {
  const [message, setMessage] = useState("");
  const [shots, setShots] = useState<string[]>([]);
  const [includeDiag, setIncludeDiag] = useState(true);
  const [status, setStatus] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const buildReport = async () => {
    const version = (await appVersion().catch(() => "")) || "unknown";
    const lines = [`Shelf Feedback (${version})`, "", message.trim() || "(no message)"];
    if (shots.length > 0) lines.push("", `Screenshots: ${shots.join(", ")}`);
    if (includeDiag) {
      const diag = await invoke("diag_report").catch(() => null);
      // iCal links carry a private key to the whole calendar, so they never go into a report.
      const { update: _u, load: _l, calendar: _c, ...settings } = useSettings.getState();
      lines.push("", "--- Diagnostics ---", JSON.stringify({ version, settings, diag }, null, 2));
    }
    return lines.join("\n");
  };

  const copyReport = async () => {
    const text = await buildReport();
    await navigator.clipboard?.writeText(text).catch(() => {});
    setStatus("Copied to clipboard");
  };

  const saveReport = async () => {
    const text = await buildReport();
    try {
      const path = await invoke<string>("diag_save_feedback", { report: text });
      setStatus(`Saved: ${path}`);
    } catch {
      setStatus("Could not save report");
    }
  };

  return (
    <div className="feedback-box">
      <textarea
        className="feedback-box__text"
        aria-label="Feedback message"
        placeholder="Describe what happened or what you'd like to see…"
        rows={3}
        value={message}
        onChange={(e) => setMessage(e.target.value)}
      />
      <div className="feedback-box__meta">
        <span className="feedback-box__check">
          <Switch label="Include diagnostic report" on={includeDiag} onFlip={() => setIncludeDiag((on) => !on)} />
          Include diagnostic report
        </span>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Attach screenshots"
          onChange={(e) => {
            const names = [...(e.target.files ?? [])].map((f) => f.name);
            if (names.length) setShots((prev) => [...prev, ...names]);
          }}
        />
        <button type="button" className="field-button" onClick={() => fileRef.current?.click()}>
          Attach screenshots
        </button>
      </div>
      {shots.length > 0 && (
        <div className="feedback-box__shots">
          {shots.map((name, i) => (
            <span key={`${name}-${i}`} className="feedback-box__shot">
              {name}
              <button type="button" aria-label={`Remove ${name}`} onClick={() => setShots((prev) => prev.filter((_, j) => j !== i))}>
                ×
              </button>
            </span>
          ))}
        </div>
      )}
      <div className="feedback-box__actions">
        <button type="button" className="field-button" onClick={() => void copyReport()}>
          Copy report
        </button>
        <button type="button" className="field-button" onClick={() => void saveReport()}>
          Save report
        </button>
        {status && <span className="feedback-box__status">{status}</span>}
      </div>
    </div>
  );
}

/** A picture of the owner's, made small here and kept in Shelf's own storage. */
function ImageRow({ row }: { row: RowDef }) {
  const input = useRef<HTMLInputElement>(null);
  const choose = (file: File | undefined) => {
    if (file) shrinkImage(file).then(saveStartImage, () => {});
  };
  return (
    <span className="image-row">
      <input ref={input} type="file" accept="image/*" hidden aria-label={row.label} onChange={(e) => choose(e.target.files?.[0])} />
      <button type="button" className="field-button" onClick={() => input.current?.click()}>
        Choose…
      </button>
      <button type="button" className="field-button" onClick={() => void saveStartImage(null)}>
        Use logo
      </button>
    </span>
  );
}

function Control({ row }: { row: RowDef }) {
  switch (row.kind) {
    case "image":
      return <ImageRow row={row} />;
    case "toggle":
      return <ToggleRow row={row} />;
    case "slider":
      return <SliderRow row={row} />;
    case "choice":
      return <ChoiceRow row={row} />;
    case "text":
      return <TextRow row={row} />;
    case "accent":
      return <AccentRow row={row} />;
    case "screen":
      return <ScreenRow row={row} />;
    case "select":
      return <SelectRow row={row} />;
    case "time":
      return <TimeRow row={row} />;
    case "version":
      return <VersionRow />;
    case "update":
      return <UpdateRow />;
    case "feedback":
      return <FeedbackRow />;
    case "action":
      return null;
  }
}

/** A fieldset turns off every control inside it at once. */
function Usable({ row, children }: { row: RowDef; children: ReactNode }) {
  const off = useSettings((s) => row.disabledWhen?.(s) ?? false);
  if (!row.disabledWhen) return <>{children}</>;
  return (
    <fieldset className="setting__control" disabled={off}>
      {children}
    </fieldset>
  );
}

function Tip({ text }: { text: string }) {
  return (
    <span className="tip" role="img" aria-label={text} title={text}>
      i
    </span>
  );
}

function Row({ row }: { row: RowDef }) {
  const seen = useSeen((s) => s.settings.includes(row.key));
  if (row.kind === "action") {
    return (
      <div className="setting setting--action">
        <button type="button" className={row.danger ? "action action--danger" : "action"} onClick={row.run}>
          {row.label}
        </button>
        <Tip text={row.tip} />
      </div>
    );
  }
  if (row.kind === "feedback") {
    return (
      <div className="setting setting--stack">
        <span className="setting__label">
          {row.label}
          <Tip text={row.tip} />
        </span>
        <Control row={row} />
      </div>
    );
  }
  return (
    <div className="setting">
      <span className="setting__label">
        {row.label}
        {row.isNew && !seen && <span className="setting__new" aria-hidden="true" />}
        <Tip text={row.tip} />
      </span>
      <Usable row={row}>
        <Control row={row} />
      </Usable>
    </div>
  );
}

export function Section({ section }: { section: SectionDef }) {
  return (
    <section className="group">
      {section.title && <h2 className="group__title">{section.title}</h2>}
      <div className="group__rows">
        {section.rows.map((row) => (
          <Row key={row.key} row={row} />
        ))}
      </div>
    </section>
  );
}
