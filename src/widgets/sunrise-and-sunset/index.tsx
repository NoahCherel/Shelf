import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_WEATHER, sunProgress, weatherProvider, type Weather } from "../../providers/weather";
import { WeatherCard } from "../_shared/WeatherCard";
import "../_shared/weather-tiles.css";

function SunriseAndSunsetTile({ data, preview }: TileProps<Weather>) {
  const w = data ?? (preview ? SAMPLE_WEATHER : null);
  const sunrise = w?.sunrise ?? "06:14";
  const sunset = w?.sunset ?? "18:05";
  const t = w ? sunProgress(sunrise, sunset) : 0.5;
  // Semicircle arc from (10, 44) to (90, 44) with radius 40
  const angle = Math.PI * (1 - t);
  const sunX = 50 + 40 * Math.cos(angle);
  const sunY = 44 - 36 * Math.sin(angle);

  return (
    <Tile width={3.04} className="wt-sun">
      <svg viewBox="0 0 100 54" className="wt-sun__arc" aria-hidden="true">
        <line x1="6" y1="44" x2="94" y2="44" stroke="var(--hairline)" strokeWidth="1.5" />
        <path d="M10 44 A40 36 0 0 1 90 44" fill="none" stroke="var(--muted)" strokeWidth="2" strokeDasharray="3 3" opacity="0.6" />
        <circle cx={sunX} cy={sunY} r="5.5" fill="#ffd60a" />
      </svg>
      <div className="wt-sun__times">
        <div className="wt-sun__row">
          <span className="wt-sun__label">Rise</span>
          <span>{w?.sunrise ?? "–"}</span>
        </div>
        <div className="wt-sun__row">
          <span className="wt-sun__label">Set</span>
          <span>{w?.sunset ?? "–"}</span>
        </div>
      </div>
    </Tile>
  );
}

export default defineWidget<Weather>({
  id: "sunrise-and-sunset",
  name: "Sunrise & Sunset",
  description: "Solar arc with sunrise and sunset times.",
  category: "weather",
  width: 3.04,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_WEATHER,
  Tile: SunriseAndSunsetTile,
  Card: WeatherCard,
  provider: weatherProvider,
});
