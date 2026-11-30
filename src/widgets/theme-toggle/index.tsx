import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { setWindowsTheme, windowsThemeProvider } from "../../providers/theme";
import "../_shared/system-tiles.css";

export function SunIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
      <path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4l1.4-1.4M17 7l1.4-1.4" />
    </svg>
  );
}

export function MoonIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M20 14.5A8.5 8.5 0 1 1 9.5 4a7 7 0 0 0 10.5 10.5Z" />
    </svg>
  );
}

function ThemeToggleTile({ data, preview }: TileProps<boolean>) {
  const dark = data ?? true;
  const pick = (nextDark: boolean) => {
    if (!preview) void setWindowsTheme(nextDark);
  };

  return (
    <Tile width={1.12} className="theme-pill">
      <button
        type="button"
        className={!dark ? "theme-pill__half theme-pill__half--on" : "theme-pill__half"}
        aria-label="Light theme"
        aria-pressed={!dark}
        onClick={() => pick(false)}
      >
        <SunIcon />
      </button>
      <button
        type="button"
        className={dark ? "theme-pill__half theme-pill__half--on" : "theme-pill__half"}
        aria-label="Dark theme"
        aria-pressed={dark}
        onClick={() => pick(true)}
      >
        <MoonIcon />
      </button>
    </Tile>
  );
}

export default defineWidget<boolean>({
  id: "theme-toggle",
  name: "Theme Toggle",
  description: "Switch Windows between light and dark mode.",
  category: "system",
  width: 1.12,
  isNew: true,
  sample: true,
  Tile: ThemeToggleTile,
  provider: windowsThemeProvider,
});
