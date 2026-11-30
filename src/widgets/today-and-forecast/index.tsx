import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, weatherCondition, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/weather-tiles.css";

function TodayAndForecastTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const upcoming = (w?.days ?? []).slice(1, 4);

  return (
    <Tile width={3.99} className="wt-todayf">
      <div className="wt-todayf__now">
        <WeatherGlyph code={w?.code ?? 2} className="wt-details__glyph" />
        <div className="wt-details__text">
          <span className="wt-details__temp">{w ? `${w.temp}°` : "–"}</span>
          <span className="wt-details__cond">{w ? (w.condition ?? weatherCondition(w.code)) : "No city"}</span>
        </div>
      </div>
      <i className="wt-divider" aria-hidden="true" />
      <div className="wt-todayf__days">
        {upcoming.map((day) => (
          <div key={day.date} className="wt-daycol">
            <span className="wt-daycol__name">{new Date(`${day.date}T12:00`).toLocaleDateString("en-GB", { weekday: "short" })}</span>
            <WeatherGlyph code={day.code} className="wt-daycol__glyph" />
            <div className="wt-daycol__temps">
              <span className="wt-daycol__hi">{day.max}°</span>
              <span className="wt-daycol__lo">{day.min}°</span>
            </div>
          </div>
        ))}
      </div>
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "today-and-forecast",
  name: "Today & Forecast",
  description: "Current temperature and condition beside the next three days.",
  category: "weather",
  width: 3.99,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: TodayAndForecastTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
