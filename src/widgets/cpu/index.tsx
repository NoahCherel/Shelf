import { defineWidget, type TileProps } from "../../core/widget";
import { Ring } from "../../design/parts/Ring";
import { Tile } from "../../design/parts/Tile";
import { systemProvider, type SystemData } from "../../providers/system";
import { SystemCard } from "../_shared/SystemCard";
import "../_shared/system-tiles.css";

function CpuTile({ data }: TileProps<SystemData>) {
  const cpu = data?.cpu;
  return (
    <Tile width={1} className="ring-tile">
      <Ring percent={cpu ?? 0} size={0.82} color="#32ade6">
        <div className="ring-tile__inner">
          <svg viewBox="0 0 24 24" className="ring-tile__icon" fill="none" stroke="#32ade6" strokeWidth="2" aria-hidden="true">
            <rect x="6" y="6" width="12" height="12" rx="2" />
            <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
          </svg>
          <span className="ring-tile__val">{cpu !== undefined ? `${cpu}%` : "–"}</span>
        </div>
      </Ring>
    </Tile>
  );
}

export default defineWidget<SystemData>({
  id: "cpu",
  name: "CPU",
  description: "Square CPU load ring gauge.",
  category: "system",
  width: 1,
  isNew: true,
  sample: { cpu: 24, memory: 62, battery: null },
  Tile: CpuTile,
  Card: SystemCard,
  provider: systemProvider,
});
