import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { minuteProvider } from "../../providers/clock";
import { useWeather, type Weather } from "../../providers/weather";
import { DateCard } from "../_shared/DateCard";
import { WeatherGlyph } from "../_shared/WeatherGlyph";
import "../_shared/clocks-shared.css";

const SAMPLE_WEATHER: Weather = { city: "Dubai", temp: 36, code: 0, days: [] };
const LETTERS = ["M", "T", "W", "T", "F", "S", "S"];

function SevenDaysTile({ data, preview }: TileProps<number>) {
  const now = new Date(data ?? Date.now());
  const weather = useWeather(preview, SAMPLE_WEATHER);
  const month = now.toLocaleDateString("en-GB", { month: "long" });

  // Monday-first week containing `now`
  const offset = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    const isToday = d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth() && d.getDate() === now.getDate();
    return { letter: LETTERS[i], num: d.getDate(), isToday };
  });

  return (
    <Tile width={4.53} className="seven-days">
      <div className="seven-days__head">
        <span className="seven-days__month">{month}</span>
        {weather && (
          <span className="seven-days__weather">
            <WeatherGlyph code={weather.code} className="seven-days__wglyph" />
            <span>{weather.temp}°</span>
          </span>
        )}
      </div>
      <div className="seven-days__row">
        {days.map((d, i) => (
          <div key={i} className={d.isToday ? "seven-days__day seven-days__day--today" : "seven-days__day"}>
            <span className="seven-days__wd">{d.letter}</span>
            <span className="seven-days__num">{d.num}</span>
          </div>
        ))}
      </div>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "seven-days",
  name: "7 Days",
  description: "Current week strip with today highlighted and temperature.",
  category: "clocks",
  width: 4.53,
  isNew: true,
  sample: new Date(2026, 9, 14, 10, 30).getTime(),
  Tile: SevenDaysTile,
  Card: DateCard,
  provider: minuteProvider,
});
