import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { dateParts, minuteProvider } from "../../providers/clock";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

function DayNumberTile({ data }: TileProps<number>) {
  const d = dateParts(data ?? Date.now());
  return (
    <Tile width={1} className="day-number">
      <span className="day-number__wd">{d.weekdayShort.toUpperCase()}</span>
      <span className="day-number__day">{d.day}</span>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "day-number",
  name: "Day Number",
  description: "Square calendar tile showing the weekday and day number.",
  category: "clocks",
  width: 1,
  isNew: true,
  sample: new Date(2026, 9, 18, 12, 0).getTime(),
  Tile: DayNumberTile,
  Card: DateCard,
  provider: minuteProvider,
});
