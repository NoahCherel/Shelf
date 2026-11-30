import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import "../_shared/system-tiles.css";

export function monthProgress(now: Date) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const percent = Math.round((dayOfMonth / daysInMonth) * 100);
  const label = now.toLocaleDateString("en-GB", { month: "short" });
  return { label, daysInMonth, dayOfMonth, percent };
}

function MonthProgressTile({ data }: TileProps<number>) {
  const info = monthProgress(new Date(data ?? Date.now()));
  const cols = Math.ceil(info.daysInMonth / 3);

  return (
    <Tile width={2.06} className="prog-tile">
      <div className="prog-tile__head">
        <span className="prog-tile__label">{info.label}</span>
        <span className="prog-tile__pct">{info.percent}%</span>
      </div>
      <div className="prog-tile__dots" style={{ gridTemplateColumns: `repeat(${cols}, auto)` }}>
        {Array.from({ length: info.daysInMonth }, (_, i) => (
          <span key={i} className={i < info.dayOfMonth ? "prog-tile__dot prog-tile__dot--on" : "prog-tile__dot"} />
        ))}
      </div>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "month-progress",
  name: "Month Progress",
  description: "Three-row dot grid showing how much of the month has passed.",
  category: "system",
  width: 2.06,
  isNew: true,
  sample: new Date(2026, 9, 18, 12, 0).getTime(),
  Tile: MonthProgressTile,
  provider: minuteProvider,
});
