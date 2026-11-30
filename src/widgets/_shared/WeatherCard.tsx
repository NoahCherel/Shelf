import { useEffect, useState, type FormEvent } from "react";
import { useSettings } from "../../core/settings";
import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { weatherCondition, type Weather } from "../../providers/weather";
import { WeatherGlyph } from "./WeatherGlyph";
import "./weather-card.css";

export function WeatherCard({ data, status, error, refresh }: TileProps<Weather>) {
  const city = useSettings((s) => s.weather.city);
  const update = useSettings((s) => s.update);
  const [draft, setDraft] = useState(city);

  useEffect(() => {
    setDraft(city);
  }, [city]);

  const save = (e: FormEvent) => {
    e.preventDefault();
    update({ weather: { city: draft.trim() } });
  };

  const hasCity = city.trim().length > 0;
  const w = data;
  const today = w?.days[0];
  const minAll = w?.days.length ? Math.min(...w.days.map((d) => d.min)) : 0;
  const maxAll = w?.days.length ? Math.max(...w.days.map((d) => d.max)) : 40;
  const span = Math.max(1, maxAll - minAll);

  return (
    <Card
      title={w?.city || "Weather"}
      pill={w ? (w.condition ?? weatherCondition(w.code)) : undefined}
      action={
        refresh
          ? { label: status === "loading" ? "Refreshing…" : "Refresh", onClick: refresh }
          : undefined
      }
    >
      {!hasCity && status !== "sample" && (
        <p className="wcard__hint">Enter a city below to load live weather and forecasts.</p>
      )}
      {error && !w && <p className="wcard__error">{error.message}</p>}

      {w && (
        <>
          <div className="wcard__hero">
            <WeatherGlyph code={w.code} className="wcard__glyph" />
            <div className="wcard__temp">{w.temp}°</div>
            <div className="wcard__meta">
              {w.feelsLike !== undefined && <span>Feels like {w.feelsLike}°</span>}
              {today && (
                <span>
                  H {today.max}° · L {today.min}°
                </span>
              )}
            </div>
          </div>

          <div className="wcard__metrics">
            <div className="wcard__metric">
              <span className="wcard__mlabel">Wind</span>
              <span className="wcard__mval">{w.windKmh !== undefined ? `${w.windKmh} km/h` : "–"}</span>
            </div>
            <div className="wcard__metric">
              <span className="wcard__mlabel">Humidity</span>
              <span className="wcard__mval">{w.humidity !== undefined ? `${w.humidity}%` : "–"}</span>
            </div>
            <div className="wcard__metric">
              <span className="wcard__mlabel">Rain / UV</span>
              <span className="wcard__mval">
                {w.rainMm !== undefined ? `${w.rainMm} mm` : "–"}
                {w.uvMax !== undefined ? ` · UV ${w.uvMax}` : ""}
              </span>
            </div>
          </div>

          {w.hourly && w.hourly.length > 0 && (
            <div className="wcard__hourly">
              {w.hourly.slice(0, 6).map((h, i) => (
                <div key={h.time} className={i === 0 ? "wcard__hour wcard__hour--now" : "wcard__hour"}>
                  <span className="wcard__hlabel">{h.label}</span>
                  <WeatherGlyph code={h.code} className="wcard__hglyph" />
                  <span className="wcard__htemp">{h.temp}°</span>
                </div>
              ))}
            </div>
          )}

          {w.days.length > 0 && (
            <div className="wcard__days">
              {w.days.slice(0, 5).map((day, i) => {
                const name = i === 0 ? "Today" : new Date(`${day.date}T12:00`).toLocaleDateString("en-GB", { weekday: "short" });
                const left = ((day.min - minAll) / span) * 100;
                const width = Math.max(8, ((day.max - day.min) / span) * 100);
                return (
                  <div key={day.date} className="wcard__day">
                    <span className="wcard__dname">{name}</span>
                    <WeatherGlyph code={day.code} className="wcard__dglyph" />
                    <span className="wcard__dmin">{day.min}°</span>
                    <div className="wcard__bar">
                      <span className="wcard__barfill" style={{ left: `${left}%`, width: `${width}%` }} />
                    </div>
                    <span className="wcard__dmax">{day.max}°</span>
                  </div>
                );
              })}
            </div>
          )}

          {(w.sunrise || w.sunset) && (
            <div className="wcard__sun">
              <span>Sunrise {w.sunrise ?? "–"}</span>
              <span>Sunset {w.sunset ?? "–"}</span>
            </div>
          )}
        </>
      )}

      <form onSubmit={save} className="wcard__form">
        <input
          className="wcard__city"
          aria-label="Weather city"
          value={draft}
          placeholder="Add a city for weather"
          spellCheck={false}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
        />
      </form>
    </Card>
  );
}
