import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherCondition, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function WeatherStatusTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const today = w?.days[0];
  const cond = w ? (w.condition ?? weatherCondition(w.code)) : "Set city";

  return (
    <Tile width={2.92} className="wt-status">
      <WeatherGlyph code={w?.code ?? 2} className="wt-details__glyph" />
      <div className="wt-status__text">
        <span className="wt-status__cond">{cond}</span>
        <span className="wt-status__sub">
          {w ? `${w.city} · ${w.temp}°${today ? ` · H ${today.max}° L ${today.min}°` : ""}` : "Click to choose a city"}
        </span>
      </div>
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "weather-status",
  name: "Weather Status",
  description: "Compact status pill with condition, city, temperature, and H/L.",
  category: "weather",
  width: 2.92,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: WeatherStatusTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
