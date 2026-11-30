import { DEFAULT_WORLD_CITIES, useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import { WorldClocksCard } from "../_shared/WorldClocksCard";
import { zonedParts } from "../_shared/worldTime";
import { DayNightIcon } from "../world-clock";
import "../_shared/clocks-shared.css";

function WorldTimeTile({ data }: TileProps<number>) {
  const cities = useSettings((s) => s.worldClocks.cities);
  const hour24 = useSettings((s) => s.hour24);
  const city = cities[0] ?? DEFAULT_WORLD_CITIES[0];
  const z = zonedParts(data ?? Date.now(), city.timeZone, hour24);

  return (
    <Tile width={3.57} className="world-time">
      <div className="world-time__left">
        <div className="world-time__city-row">
          <DayNightIcon isNight={z.isNight} className="world-clock__icon" />
          <span className="world-time__city">{city.label}</span>
        </div>
        <span className="world-time__offset">{z.offsetLabel}</span>
      </div>
      <div className="world-time__right">
        <span className="world-time__clock">{z.time}</span>
        {z.suffix && <span className="world-time__suffix">{z.suffix}</span>}
      </div>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "world-time",
  name: "World Time",
  description: "One world city in large type with its relative time offset.",
  category: "clocks",
  width: 3.57,
  isNew: true,
  sample: new Date(2026, 9, 18, 14, 15).getTime(),
  Tile: WorldTimeTile,
  Card: WorldClocksCard,
  provider: minuteProvider,
  menu: () => [
    {
      label: "Cycle city",
      onClick: () => {
        const cur = useSettings.getState().worldClocks.cities;
        if (cur.length > 1) {
          useSettings.getState().update({ worldClocks: { cities: [...cur.slice(1), cur[0]] } });
        }
      },
    },
  ],
});
