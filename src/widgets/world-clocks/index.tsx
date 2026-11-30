import { DEFAULT_WORLD_CITIES, useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import { AnalogFace } from "../_shared/AnalogFace";
import { WorldClocksCard } from "../_shared/WorldClocksCard";
import { zonedParts } from "../_shared/worldTime";
import "../_shared/clocks-shared.css";

function WorldClocksTile({ data }: TileProps<number>) {
  const cities = useSettings((s) => s.worldClocks.cities);
  const hour24 = useSettings((s) => s.hour24);
  const now = data ?? Date.now();
  const list = [0, 1, 2].map((i) => cities[i] ?? DEFAULT_WORLD_CITIES[i]);

  return (
    <Tile width={2.56} className="world-clocks">
      {list.map((city) => {
        const z = zonedParts(now, city.timeZone, hour24);
        return (
          <div key={city.code} className="world-clocks__item">
            <AnalogFace
              hour={z.hour}
              minute={z.minute}
              variant={z.isNight ? "mini-night" : "mini-day"}
              className="world-clocks__dial"
            />
            <span className="world-clocks__code">{city.code}</span>
          </div>
        );
      })}
    </Tile>
  );
}

export default defineWidget<number>({
  id: "world-clocks",
  name: "World Clocks",
  description: "Three analog dials with city codes; dark dials at night.",
  category: "clocks",
  width: 2.56,
  isNew: true,
  sample: new Date(2026, 9, 18, 14, 15).getTime(),
  Tile: WorldClocksTile,
  Card: WorldClocksCard,
  provider: minuteProvider,
});
