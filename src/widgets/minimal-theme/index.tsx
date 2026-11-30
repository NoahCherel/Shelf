import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { setWindowsTheme, windowsThemeProvider } from "../../providers/theme";
import { MoonIcon, SunIcon } from "../theme-toggle";
import "../_shared/system-tiles.css";

function MinimalThemeTile({ data, preview }: TileProps<boolean>) {
  const dark = data ?? true;
  return (
    <Tile
      width={1}
      className="min-theme"
      onClick={() => {
        if (!preview) void setWindowsTheme(!dark);
      }}
    >
      {dark ? <MoonIcon className="min-theme__svg" /> : <SunIcon className="min-theme__svg" />}
    </Tile>
  );
}

export default defineWidget<boolean>({
  id: "minimal-theme",
  name: "Minimal Theme",
  description: "Compact button to toggle Windows light and dark mode.",
  category: "system",
  width: 1,
  isNew: true,
  sample: true,
  Tile: MinimalThemeTile,
  provider: windowsThemeProvider,
});
