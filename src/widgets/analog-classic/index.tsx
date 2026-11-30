import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { clockProvider } from "../../providers/clock";
import { AnalogFace } from "../_shared/AnalogFace";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

function AnalogClassicTile({ data }: TileProps<number>) {
  const d = new Date(data ?? Date.now());
  return (
    <Tile width={1} className="analog-tile">
      <AnalogFace
        hour={d.getHours()}
        minute={d.getMinutes()}
        second={d.getSeconds()}
        variant="classic-light"
        className="analog-tile__svg"
      />
    </Tile>
  );
}

export default defineWidget<number>({
  id: "analog-classic",
  name: "Analog Classic",
  description: "Classic light-face analog clock with sweeping second hand.",
  category: "clocks",
  width: 1,
  isNew: true,
  sample: new Date(2026, 9, 18, 10, 9, 30).getTime(),
  Tile: AnalogClassicTile,
  Card: DateCard,
  provider: clockProvider,
});
