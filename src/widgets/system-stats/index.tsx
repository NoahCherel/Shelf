import { defineWidget, type TileProps } from "../../core/widget";
import { Gauge } from "../_shared/Gauge";
import { Tile } from "../../design/parts/Tile";
import { systemProvider, type SystemData } from "../../providers/system";
import { SystemCard } from "../_shared/SystemCard";


function SystemStatsTile({ data }: TileProps<SystemData>) {
  return (
    <Tile width={2.14} className="stats">
      <Gauge value={data?.cpu} label="CPU" />
      <Gauge value={data?.memory} label="RAM" />
    </Tile>
  );
}

export default defineWidget<SystemData>({
  id: "system-stats",
  name: "System Stats",
  description: "Live CPU and memory load as two rings.",
  category: "system",
  width: 2.14,
  sample: { cpu: 9, memory: 69, battery: null },
  Tile: SystemStatsTile,
  Card: SystemCard,
  provider: systemProvider,
});
