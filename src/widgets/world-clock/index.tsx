import { DEFAULT_WORLD_CITIES, useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import { WorldClocksCard } from "../_shared/WorldClocksCard";
import { zonedParts } from "../_shared/worldTime";
import "../_shared/clocks-shared.css";

export function DayNightIcon({ isNight, className }: { isNight: boolean; className?: string }) {
  return isNight ? (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" fill="#64d2ff" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="5.2" fill="#ffd60a" />
      <g stroke="#ffd60a" strokeWidth="2" strokeLinecap="round">
        <line x1="12" y1="2.5" x2="12" y2="4.5" />
        <line x1="12" y1="19.5" x2="12" y2="21.5" />
        <line x1="2.5" y1="12" x2="4.5" y2="12" />
        <line x1="19.5" y1="12" x2="21.5" y2="12" />
      </g>
    </svg>
  );
}

function WorldClockTile({ data }: TileProps<number>) {
  const cities = useSettings((s) => s.worldClocks.cities);
  const hour24 = useSettings((s) => s.hour24);
  const now = data ?? Date.now();
  const list = [0, 1, 2].map((i) => cities[i] ?? DEFAULT_WORLD_CITIES[i]);

  return (
    <Tile width={3.39} className="world-clock">
      {list.map((city) => {
        const z = zonedParts(now, city.timeZone, hour24);
        return (
          <div key={city.timeZone} className="world-clock__row">
            <DayNightIcon isNight={z.isNight} className="world-clock__icon" />
            <span className="world-clock__city">{city.label}</span>
            <span className="world-clock__offset">{z.shortOffset}</span>
            <span className="world-clock__time">
              {z.time}
              {z.suffix ? ` ${z.suffix}` : ""}
            </span>
          </div>
        );
      })}
    </Tile>
  );
}

export default defineWidget<number>({
  id: "world-clock",
  name: "World Clock",
  description: "Three cities with day/night icons, time offset, and local time.",
  category: "clocks",
  width: 3.39,
  isNew: true,
  sample: new Date(2026, 9, 18, 14, 15).getTime(),
  Tile: WorldClockTile,
  Card: WorldClocksCard,
  provider: minuteProvider,
});
