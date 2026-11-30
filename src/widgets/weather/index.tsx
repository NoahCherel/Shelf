import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function WeatherTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const today = w?.days[0];

  return (
    <Tile width={1.9} className="wt-basic">
      <WeatherGlyph code={w?.code ?? 2} className="wt-basic__glyph" />
      <div className="wt-basic__right">
        <span className="wt-basic__temp">{w ? `${w.temp}°` : "–"}</span>
        <span className="wt-basic__hl">{today ? `H ${today.max}° L ${today.min}°` : "Set city"}</span>
      </div>
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "weather",
  name: "Weather",
  description: "Current weather icon, temperature, and today's high/low.",
  category: "weather",
  width: 1.9,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: WeatherTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
