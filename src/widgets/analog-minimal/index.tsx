import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import { AnalogFace } from "../_shared/AnalogFace";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

function AnalogMinimalTile({ data }: TileProps<number>) {
  const d = new Date(data ?? Date.now());
  return (
    <Tile width={1} className="analog-tile">
      <AnalogFace
        hour={d.getHours()}
        minute={d.getMinutes()}
        variant="minimal"
        className="analog-tile__svg"
      />
    </Tile>
  );
}

export default defineWidget<number>({
  id: "analog-minimal",
  name: "Analog Minimal",
  description: "Minimalist analog clock with hour ticks and amber centre.",
  category: "clocks",
  width: 1,
  isNew: true,
  sample: new Date(2026, 9, 18, 10, 9).getTime(),
  Tile: AnalogMinimalTile,
  Card: DateCard,
  provider: minuteProvider,
});
