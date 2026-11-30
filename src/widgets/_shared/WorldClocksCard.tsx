import { DEFAULT_WORLD_CITIES, useSettings, type WorldCity } from "../../core/settings";
import type { TileProps } from "../../core/widget";
import { DateCard } from "./DateCard";
import { WORLD_CITY_PRESETS, zonedParts } from "./worldTime";

/** Calendar card plus selectors for the 3 world clock cities. */
export function WorldClocksCard(props: TileProps<number>) {
  const cities = useSettings((s) => s.worldClocks.cities);
  const hour24 = useSettings((s) => s.hour24);
  const update = useSettings((s) => s.update);
  const now = props.data ?? Date.now();

  const slots: WorldCity[] = [0, 1, 2].map((i) => cities[i] ?? DEFAULT_WORLD_CITIES[i]);

  const changeCity = (index: number, timeZone: string) => {
    const preset = WORLD_CITY_PRESETS.find((c) => c.timeZone === timeZone);
    if (!preset) return;
    const next = slots.map((c, i) => (i === index ? preset : c));
    update({ worldClocks: { cities: next } });
  };

  return (
    <div className="worldcard">
      <div className="worldcard__list">
        {slots.map((city, i) => {
          const z = zonedParts(now, city.timeZone, hour24);
          return (
            <div key={i} className="worldcard__row">
              <select
                className="worldcard__select"
                aria-label={`World city ${i + 1}`}
                value={city.timeZone}
                onChange={(e) => changeCity(i, e.target.value)}
              >
                {WORLD_CITY_PRESETS.map((p) => (
                  <option key={p.timeZone} value={p.timeZone}>
                    {p.label} ({p.code})
                  </option>
                ))}
              </select>
              <span className="worldcard__time">
                {z.time}
                {z.suffix ? ` ${z.suffix}` : ""}
              </span>
            </div>
          );
        })}
      </div>
      <DateCard {...props} />
    </div>
  );
}
