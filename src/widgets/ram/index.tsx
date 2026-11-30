import { defineWidget, type TileProps } from "../../core/widget";
import { Gauge } from "../_shared/Gauge";
import { Tile } from "../../design/parts/Tile";
import { systemProvider, type SystemData } from "../../providers/system";
import { SystemCard } from "../_shared/SystemCard";
import "../_shared/system-tiles.css";

function RamTile({ data }: TileProps<SystemData>) {
  return (
    <Tile width={1} className="stats">
      <Gauge value={data?.memory} label="RAM" />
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
