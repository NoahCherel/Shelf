import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import "../_shared/system-tiles.css";

const TOTAL_DOTS = 36;

export function yearProgress(now: Date) {
  const year = now.getFullYear();
  const start = new Date(year, 0, 1).getTime();
  const end = new Date(year + 1, 0, 1).getTime();
  const totalDays = Math.round((end - start) / 86_400_000);
  const dayOfYear = Math.floor((new Date(year, now.getMonth(), now.getDate()).getTime() - start) / 86_400_000) + 1;
  const percent = Math.round((dayOfYear / totalDays) * 100);
  const filled = Math.round((dayOfYear / totalDays) * TOTAL_DOTS);
  return { year, dayOfYear, totalDays, percent, filled, total: TOTAL_DOTS };
}

function YearProgressTile({ data }: TileProps<number>) {
  const info = yearProgress(new Date(data ?? Date.now()));

  return (
    <Tile width={2.36} className="prog-tile">
      <div className="prog-tile__head">
        <span className="prog-tile__label">{info.year}</span>
        <span className="prog-tile__pct">{info.percent}%</span>
      </div>
      <div className="prog-tile__dots" style={{ gridTemplateColumns: "repeat(12, auto)" }}>
        {Array.from({ length: info.total }, (_, i) => (
          <span key={i} className={i < info.filled ? "prog-tile__dot prog-tile__dot--on" : "prog-tile__dot"} />
        ))}
      </div>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "year-progress",
  name: "Year Progress",
  description: "Dot grid showing how much of the year has passed.",
  category: "system",
  width: 2.36,
  isNew: true,
  sample: new Date(2026, 9, 18, 12, 0).getTime(),
  Tile: YearProgressTile,
  provider: minuteProvider,
});
