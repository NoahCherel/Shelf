import { defineWidget, type TileProps } from "../../core/widget";
import { Gauge } from "../_shared/Gauge";
import { Tile } from "../../design/parts/Tile";
import { systemProvider, type SystemData } from "../../providers/system";
import { SystemCard } from "../_shared/SystemCard";
import "../_shared/system-tiles.css";

function CpuTile({ data }: TileProps<SystemData>) {
  return (
    <Tile width={1} className="stats">
      <Gauge value={data?.cpu} label="CPU" />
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
