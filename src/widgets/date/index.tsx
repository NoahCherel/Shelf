import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { dateParts, minuteProvider } from "../../providers/clock";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

function DateTile({ data }: TileProps<number>) {
  const d = dateParts(data ?? Date.now());
  return (
    <Tile width={3.04} className="date-tile">
      <span className="date-tile__weekday">{d.weekday}</span>
      <span className="date-tile__date">
        {d.month} {d.day}
      </span>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "date",
  name: "Date",
  description: "Full weekday above today's date in large type.",
  category: "clocks",
  width: 3.04,
  isNew: true,
  sample: new Date(2026, 9, 18, 12, 0).getTime(),
  Tile: DateTile,
  Card: DateCard,
  provider: minuteProvider,
});
