import { invoke } from "../../core/tauri";
import { useSettings, type SettingsData } from "../../core/settings";

/** A value kept outside the settings file, like Windows' own startup list. */
interface External<V> {
  read: () => Promise<V>;
  write: (value: V) => Promise<unknown>;
}

interface Common {
  /** Dotted path into settings, like "weather.city". */
  key: string;
  label: string;
  tip: string;
  /** Runs after the setting changes. */
  onChange?: (value: never) => void;
  /** Shown but out of use while this holds, as when another setting overrides it. */
  disabledWhen?: (s: SettingsData) => boolean;
  /** Marks a recently added setting with a red dot until seen. */
  isNew?: boolean;
}

export type RowDef =
  | (Common & { kind: "toggle"; external?: External<boolean> })
  | (Common & { kind: "slider"; min: number; max: number; marks: Record<string, number> })
  | (Common & { kind: "choice"; options: { value: string; label: string }[] })
  | (Common & { kind: "text"; placeholder?: string })
  | (Common & { kind: "accent" })
  | (Common & { kind: "screen" })
  | (Common & { kind: "select"; options: { value: string; label: string }[] })
  | (Common & { kind: "time" })
  | (Common & { kind: "image" })
  | (Common & { kind: "action"; run: () => void; danger?: boolean })
  | (Common & { kind: "version" })
  | (Common & { kind: "update" })
  | (Common & { kind: "feedback" });

export interface SectionDef {
  title?: string;
  rows: RowDef[];
}

export interface PageDef {
  id: string;
  title: string;
  groups: SectionDef[];
}

type Options<T> = Omit<T, "key" | "kind">;

export const section = (title: string | undefined, rows: RowDef[]): SectionDef => ({ title, rows });
export const toggle = (key: string, o: Options<Extract<RowDef, { kind: "toggle" }>>): RowDef => ({ kind: "toggle", key, ...o });
export const slider = (key: string, o: Options<Extract<RowDef, { kind: "slider" }>>): RowDef => ({ kind: "slider", key, ...o });
const choice = (key: string, o: Options<Extract<RowDef, { kind: "choice" }>>): RowDef => ({ kind: "choice", key, ...o });
const text = (key: string, o: Options<Extract<RowDef, { kind: "text" }>>): RowDef => ({ kind: "text", key, ...o });
const select = (key: string, o: Options<Extract<RowDef, { kind: "select" }>>): RowDef => ({ kind: "select", key, ...o });
const time = (key: string, o: Options<Extract<RowDef, { kind: "time" }>>): RowDef => ({ kind: "time", key, ...o });

const quietOff = (s: SettingsData) => !s.quietHours.on;

/** Tells the dock which screen to sit on, from both rows that decide it. */
const moveDock = () => {
  const { display, displayMonitor } = useSettings.getState();
  void invoke("set_dock_display", { mode: display, monitor: displayMonitor }).catch(() => {});
};

/** The Apple system palette (G-09). */
export const ACCENTS = [
  { name: "Blue", color: "#0a84ff" },
  { name: "Purple", color: "#bf5af2" },
  { name: "Pink", color: "#ff375f" },
  { name: "Red", color: "#ff453a" },
  { name: "Orange", color: "#ff9f0a" },
  { name: "Yellow", color: "#ffd60a" },
  { name: "Green", color: "#30d158" },
  { name: "Teal", color: "#64d2ff" },
  { name: "Graphite", color: "#8e8e93" },
];

export const SCHEMA: PageDef[] = [
  {
    id: "appearance",
    title: "Appearance",
    groups: [
      section("Dock style", [
        choice("style", {
          label: "Style",
          tip: "Liquid Glass bends what's behind the dock, and iOS Glass tints it more deeply. Midnight, Black and White are solid and use the least power. Clear has no bar, only widgets.",
          options: [
            { value: "liquid", label: "Liquid Glass" },
            { value: "ios", label: "iOS Glass" },
            { value: "midnight", label: "Midnight" },
            { value: "black", label: "Black" },
            { value: "white", label: "White" },
            { value: "clear", label: "Clear" },
          ],
        }),
        choice("clearMaterial", {
          label: "Clear widgets",
          tip: "With Clear, what the widgets are made of: frosted glass, or solid black or white.",
          options: [
            { value: "frosted", label: "Frosted" },
            { value: "black", label: "Black" },
            { value: "white", label: "White" },
          ],
          disabledWhen: (s) => s.style !== "clear",
        }),
        toggle("visibleInCaptures", {
          label: "Show in screenshots",
          tip: "The dock appears in screenshots and screen sharing. The glass styles then use a solid background, as live glass needs the dock left out of captures.",
        }),
        choice("theme", {
          label: "Theme",
          tip: "Auto follows Windows' light or dark mode.",
          options: [
            { value: "auto", label: "Auto" },
            { value: "dark", label: "Dark" },
            { value: "light", label: "Light" },
          ],
        }),
        { kind: "accent", key: "accent", label: "Accent", tip: "Used for switches, rings, the open-app dots and highlights. Album art follows the cover of what's playing.", isNew: true },
      ]),
    ],
  },
  {
    id: "dock",
    title: "Dock",
    groups: [
      section(undefined, [
        slider("size", {
          label: "Size",
          tip: "How tall the dock's tiles are. Everything scales with it.",
          min: 40,
          max: 62,
          marks: { S: 40, M: 50, L: 62 },
        }),
      ]),
      section("Position", [
        choice("display", {
          label: "Displays",
          tip: "One screen keeps the dock on the screen you pick, and brings it back there when it's plugged in again. All screens puts a dock on each. Follow pointer moves it to a screen when you hold the pointer at that screen's edge.",
          options: [
            { value: "single", label: "One screen" },
            { value: "all", label: "All screens" },
            { value: "follow", label: "Follow pointer" },
          ],
          onChange: moveDock,
          isNew: true,
        }),
        {
          kind: "screen",
          key: "displayMonitor",
          label: "Screen",
          tip: "The screen the dock sits on. While it's unplugged, the dock waits on the main screen.",
          disabledWhen: (s) => s.display !== "single",
          onChange: moveDock,
        },
        choice("edge", {
          label: "Screen edge",
          tip: "Which edge the dock sits on. You can also drag it there by an empty spot.",
          options: [
            { value: "bottom", label: "Bottom" },
            { value: "top", label: "Top" },
          ],
        }),
        choice("dockWidth", {
          label: "Width",
          tip: "Pill fits its contents. Full width spans the whole edge, like the taskbar.",
          options: [
            { value: "pill", label: "Pill" },
            { value: "full", label: "Full width" },
          ],
        }),
        toggle("floatOverWindows", {
          label: "Float over windows",
          tip: "The dock sits on top of your apps, and they use the whole screen. Off, maximized windows stop short of it. Auto-hide always floats.",
          disabledWhen: (s) => s.autoHide,
        }),
        toggle("autoHide", {
          label: "Auto-hide",
          tip: "The dock slides away when you're not using it, and comes back when the pointer touches its edge or Start opens.",
        }),
        toggle("showOnDesktop", {
          label: "Stay up on the desktop",
          tip: "With auto-hide, the dock stays up whenever no app is in front.",
          disabledWhen: (s) => !s.autoHide,
        }),
        slider("edgeGap", {
          label: "Distance from edge",
          tip: "The space between the dock and its edge of the screen. A full-width dock sits right on the edge.",
          min: 0,
          max: 24,
          marks: {},
        }),
        slider("spacing", {
          label: "Spacing",
          tip: "The space between widgets.",
          min: 0,
          max: 24,
          marks: {},
        }),
      ]),
      section("Apps", [
        toggle("hoverNames", { label: "Names on hover", tip: "Shows the name of an app or widget above it when the pointer rests on it." }),
        toggle("previews", { label: "Window previews", tip: "Shows pictures of an open app's windows when the pointer rests on it. Off, its name shows instead." }),
        { kind: "image", key: "startImage", label: "Start image", tip: "A picture of yours on the Start button, instead of the logo." },
      ]),
      section("Clock", [
        toggle("hour24", { label: "24-hour time", tip: "Shows 17:30 rather than 5:30 PM on every clock." }),
        toggle("seconds", { label: "Seconds", tip: "Shows seconds on the Clock widget." }),
      ]),
      section("Arranging", [
        toggle("lockDock", { label: "Lock dock", tip: "Widgets can then only be moved while the widget picker is open." }),
        toggle("magnify", { label: "Magnify apps", tip: "Apps swell under the pointer, and their neighbours a little, as on a Mac.", isNew: true }),
        toggle("recentApps", { label: "Recent apps", tip: "Up to three apps closed lately stay on the dock after a divider, to open again in a click.", isNew: true }),
      ]),
    ],
  },
  {
    id: "general",
    title: "General",
    groups: [
      section("Windows", [
        choice("taskbarMode", {
          label: "Windows taskbar",
          tip: "Hidden removes it entirely. Auto-hide lets it slide up from the bottom edge.",
          options: [
            { value: "hidden", label: "Hidden" },
            { value: "autohide", label: "Auto-hide" },
          ],
          onChange: (mode: never) => void invoke("set_taskbar_mode", { mode }).catch(() => {}),
        }),
        toggle("launchAtStartup", {
          label: "Launch at startup",
          tip: "Starts Shelf when you sign in to Windows. This reads Windows' own list, including Task Manager's Startup apps, so it stays right if you change it there.",
          external: {
            read: () => invoke<boolean>("autostart_get"),
            write: (on) => invoke("autostart_set", { on }),
          },
        }),
      ]),
      section("Weather", [
        text("weather.city", { label: "Weather city", tip: "Used by Clock & Weather, Today and the date card.", placeholder: "Add a city" }),
      ]),
      section(undefined, [
        {
          kind: "action",
          key: "quit",
          label: "Quit Shelf",
          tip: "Closes the dock and puts your Windows taskbar back as it was.",
          danger: true,
          run: () => void invoke("quit").catch(() => {}),
        },
      ]),
    ],
  },
  {
    id: "automations",
    title: "Automations",
    groups: [
      section("Alerts", [
        toggle("automations.aiLimits", { label: "AI limits", tip: "Warns when a Claude limit reaches 80%, and again at 95%.", isNew: true }),
        toggle("automations.reviewTodos", {
          label: "GitHub reviews → To-dos",
          tip: "Turns open GitHub pull request review requests into tasks in Todos (requires a GitHub token).",
          isNew: true,
        }),
        toggle("automations.meetingPause", {
          label: "Pause music before meetings",
          tip: "Pauses playing media about 1 minute before a scheduled calendar event.",
          isNew: true,
        }),
        toggle("automations.renewals", {
          label: "Renewal reminders",
          tip: "Reminds you 3 days before a tracked subscription renews.",
          isNew: true,
        }),
        toggle("automations.screenTimeSummary", {
          label: "Screen Time summaries",
          tip: "Shows a daily summary at your chosen time and a weekly summary on Mondays.",
          isNew: true,
        }),
        time("screenTime.dailySummaryTime", {
          label: "Daily summary time",
          tip: "Local time when the daily Screen Time summary toast appears.",
          disabledWhen: (s) => !s.automations.screenTimeSummary,
        }),
        toggle("screenTime.trackWebsites", {
          label: "Track websites in Screen Time",
          tip: "Keeps only the site's name, such as YouTube, from browser window titles: never the page, the address, or a private window. Stays on this PC.",
          isNew: true,
        }),
        select("alertTone", {
          label: "Alert sound",
          tip: "Played with each alert. Picking one plays it.",
          options: [
            { value: "none", label: "None" },
            { value: "notify", label: "Notify" },
            { value: "calendar", label: "Calendar" },
            { value: "chimes", label: "Chimes" },
            { value: "ding", label: "Ding" },
            { value: "tada", label: "Tada" },
            { value: "alarm", label: "Alarm" },
          ],
          onChange: (name: never) => void invoke("play_tone", { name }).catch(() => {}),
          isNew: true,
        }),
      ]),
      section("Quiet hours", [
        toggle("quietHours.on", { label: "Quiet hours", tip: "Holds every alert during these hours. Held alerts show when quiet hours end.", isNew: true }),
        time("quietHours.from", { label: "From", tip: "Quiet hours can run past midnight.", disabledWhen: quietOff }),
        time("quietHours.to", { label: "To", tip: "Quiet hours can run past midnight.", disabledWhen: quietOff }),
      ]),
    ],
  },
  {
    id: "about",
    title: "About",
    groups: [
      section(undefined, [
        { kind: "version", key: "version", label: "Version", tip: "A private build, rebuilt from source." },
        { kind: "update", key: "update", label: "Updates", tip: "Checks GitHub Releases for a newer version of Shelf." },
      ]),
      section("Feedback", [
        { kind: "feedback", key: "feedback", label: "Send feedback", tip: "Describe a bug or idea, attach screenshots, and bundle a diagnostic report without any API keys." },
      ]),
    ],
  },
];

export function readPath(key: string): unknown {
  return key.split(".").reduce<unknown>((value, part) => (value as Record<string, unknown> | undefined)?.[part], useSettings.getState());
}

export function writePath(key: string, value: unknown): void {
  const [head, leaf] = key.split(".");
  const state = useSettings.getState() as unknown as Record<string, Record<string, unknown>>;
  useSettings.getState().update(leaf ? { [head]: { ...state[head], [leaf]: value } } : { [head]: value });
}
