import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import "../_shared/system-tiles.css";

const TOTAL_DOTS = 12;

export function dayProgress(now: Date) {
  const mins = now.getHours() * 60 + now.getMinutes();
  const frac = mins / 1440;
  const percent = Math.round(frac * 100);
  const filled = Math.round(frac * TOTAL_DOTS);
  const dateLabel = now.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  return { dateLabel, filled, total: TOTAL_DOTS, percent };
}

function DayProgressTile({ data }: TileProps<number>) {
  const info = dayProgress(new Date(data ?? Date.now()));

  return (
    <Tile width={2.39} className="prog-tile">
      <div className="prog-tile__head">
        <span className="prog-tile__label">{info.dateLabel}</span>
        <span className="prog-tile__pct">{info.percent}%</span>
      </div>
      <div className="prog-tile__dots" style={{ gridTemplateColumns: "repeat(6, auto)" }}>
        {Array.from({ length: info.total }, (_, i) => (
          <span
            key={i}
            className={i < info.filled ? "prog-tile__dot prog-tile__dot--lg prog-tile__dot--on" : "prog-tile__dot prog-tile__dot--lg"}
          />
        ))}
      </div>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "day-progress",
  name: "Day Progress",
  description: "Dot progress bar showing how much of today has passed.",
  category: "system",
  width: 2.39,
  isNew: true,
  sample: new Date(2026, 9, 18, 16, 0).getTime(),
  Tile: DayProgressTile,
  provider: minuteProvider,
});
