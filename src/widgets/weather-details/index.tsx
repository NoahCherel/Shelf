import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherCondition, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function WeatherDetailsTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const today = w?.days[0];
  const cond = w ? (w.condition ?? weatherCondition(w.code)) : "No city";

  return (
    <Tile width={3.34} className="wt-details">
      <div className="wt-details__left">
        <WeatherGlyph code={w?.code ?? 2} className="wt-details__glyph" />
        <div className="wt-details__text">
          <span className="wt-details__temp">{w ? `${w.temp}°` : "–"}</span>
          <span className="wt-details__cond">{cond}</span>
        </div>
      </div>
      <i className="wt-divider" aria-hidden="true" />
      <div className="wt-details__rows">
        <div className="wt-details__row">
          <span className="wt-details__k">Wind</span>
          <span>{w?.windKmh !== undefined ? `${w.windKmh} km/h` : "–"}</span>
        </div>
        <div className="wt-details__row">
          <span className="wt-details__k">Rain</span>
          <span>{w?.rainMm !== undefined ? `${w.rainMm} mm` : "–"}</span>
        </div>
        <div className="wt-details__row">
          <span className="wt-details__k">H / L</span>
          <span>{today ? `${today.max}° / ${today.min}°` : "–"}</span>
        </div>
      </div>
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "weather-details",
  name: "Weather Details",
  description: "Temperature and condition beside wind, rain, and high/low.",
  category: "weather",
  width: 3.34,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: WeatherDetailsTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
