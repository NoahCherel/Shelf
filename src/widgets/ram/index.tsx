import { defineWidget, type TileProps } from "../../core/widget";
import { Ring } from "../../design/parts/Ring";
import { Tile } from "../../design/parts/Tile";
import { systemProvider, type SystemData } from "../../providers/system";
import { SystemCard } from "../_shared/SystemCard";
import "../_shared/system-tiles.css";

function RamTile({ data }: TileProps<SystemData>) {
  const mem = data?.memory;
  return (
    <Tile width={1} className="ring-tile">
      <Ring percent={mem ?? 0} size={0.82} color="#0a84ff">
        <div className="ring-tile__inner">
          <svg viewBox="0 0 24 24" className="ring-tile__icon" fill="none" stroke="#0a84ff" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="7" width="18" height="10" rx="2" />
            <path d="M7 10v4M12 10v4M17 10v4" />
          </svg>
          <span className="ring-tile__val">{mem !== undefined ? `${mem}%` : "–"}</span>
        </div>
      </Ring>
    </Tile>
  );
}

export default defineWidget<SystemData>({
  id: "ram",
  name: "RAM",
  description: "Square memory usage ring gauge.",
  category: "system",
  width: 1,
  isNew: true,
  sample: { cpu: 24, memory: 62, battery: null },
  Tile: RamTile,
  Card: SystemCard,
  provider: systemProvider,
});
