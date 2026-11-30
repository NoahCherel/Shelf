import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function WeatherForecastTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const days = (w?.days ?? []).slice(0, 4);

  return (
    <Tile width={3.57} className="wt-forecast">
      {days.length > 0 ? (
        days.map((day, i) => (
          <div key={day.date} className="wt-daycol">
            <span className="wt-daycol__name">
              {i === 0 ? "Today" : new Date(`${day.date}T12:00`).toLocaleDateString("en-GB", { weekday: "short" })}
            </span>
            <WeatherGlyph code={day.code} className="wt-daycol__glyph" />
            <div className="wt-daycol__temps">
              <span className="wt-daycol__hi">{day.max}°</span>
              <span className="wt-daycol__lo">{day.min}°</span>
            </div>
          </div>
        ))
      ) : (
        <span className="wt-daycol__name">Add city in Weather card</span>
      )}
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "weather-forecast",
  name: "Weather Forecast",
  description: "Four-day forecast with weather icons, highs, and lows.",
  category: "weather",
  width: 3.57,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: WeatherForecastTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
