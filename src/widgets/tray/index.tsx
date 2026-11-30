import { useRef } from "react";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import "../_shared/system-tiles.css";

function TrayTile({ preview }: TileProps<null>) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <Tile
      width={1}
      className="sys-tray"
      onClick={() => {
        if (preview) return;
        const r = ref.current?.getBoundingClientRect();
        invoke("tray_toggle", { tileX: r?.left ?? 0, tileWidth: r?.width ?? 50 }).catch(() => {});
      }}
    >
      <div ref={ref} className="sys-tray__inner">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className="sys-tray__svg" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </div>
    </Tile>
  );
}

export default defineWidget<null>({
  id: "tray",
  name: "Tray",
  description: "Shows hidden Windows system tray icons.",
  category: "system",
  width: 1,
  isNew: true,
  sample: null,
  Tile: TrayTile,
});
