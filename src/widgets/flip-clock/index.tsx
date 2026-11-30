import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider, timeParts } from "../../providers/clock";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

function FlipClockTile({ data }: TileProps<number>) {
  const hour24 = useSettings((s) => s.hour24);
  const parts = timeParts(data ?? Date.now(), hour24);
  const [hours, minutes] = parts.time.split(":");

  return (
    <Tile width={2.51} className="flip-clock">
      <span className="flip-clock__card">{hours}</span>
      <span className="flip-clock__sep" aria-hidden="true">:</span>
      <span className="flip-clock__card">{minutes}</span>
      {parts.suffix && <span className="flip-clock__suffix">{parts.suffix}</span>}
    </Tile>
  );
}

export default defineWidget<number>({
  id: "flip-clock",
  name: "Flip Clock",
  description: "Split-flap digital clock cards, 12- or 24-hour.",
  category: "clocks",
  width: 2.51,
  isNew: true,
  sample: new Date(2026, 9, 18, 17, 43).getTime(),
  Tile: FlipClockTile,
  Card: DateCard,
  provider: minuteProvider,
});
