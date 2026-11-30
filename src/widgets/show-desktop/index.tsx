import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import "./show-desktop.css";

export function ShowDesktopTile({ preview }: TileProps<null>) {
  return (
    <Tile
      width={1}
      className="sd-tile"
      onClick={() => {
        if (!preview) void invoke("show_desktop").catch(() => {});
      }}
    >
      <svg className="sd-tile__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="3" y="4" width="18" height="13" rx="2.2" />
        <path d="M8 20h8M12 17v3" />
        <path d="M7 13h4" />
      </svg>
    </Tile>
  );
}

export default defineWidget<null>({
  id: "show-desktop",
  name: "Show Desktop",
  description: "Minimizes or restores all windows to reveal the desktop in one click.",
  category: "apps-files",
  width: 1,
  isNew: true,
  sample: null,
  Tile: ShowDesktopTile,
});
