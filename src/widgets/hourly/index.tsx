import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function HourlyTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const hours = (w?.hourly ?? []).slice(0, 6);

  return (
    <Tile width={4.17} className="wt-hourly">
      {hours.length > 0 ? (
        hours.map((h, i) => (
          <div key={h.time} className={i === 0 ? "wt-hourly__col wt-hourly__col--now" : "wt-hourly__col"}>
            <span className="wt-daycol__name">{h.label}</span>
            <WeatherGlyph code={h.code} className="wt-daycol__glyph" />
            <span className="wt-daycol__hi">{h.temp}°</span>
          </div>
        ))
      ) : (
        <span className="wt-daycol__name">Add city in Weather card</span>
      )}
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "hourly",
  name: "Hourly",
  description: "Next six hours of temperature and conditions.",
  category: "weather",
  width: 4.17,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: HourlyTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
