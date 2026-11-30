import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import { formatTemp, temperatureProvider, type TemperatureData } from "../../providers/hardware";
import "../_shared/system-tiles.css";

const SAMPLE_TEMP: TemperatureData = {
  primary_c: 58,
  primary_name: "CPU Package",
  sensors: [
    { name: "CPU Package", temp_c: 58, max_c: 85 },
    { name: "NVMe SSD", temp_c: 41, max_c: 70 },
  ],
  history: [52, 54, 55, 57, 56, 58],
  cpu: 24,
  memory: 62,
};

function arcColor(c: number | null): string {
  if (c === null) return "var(--muted)";
  if (c >= 80) return "var(--error)";
  if (c >= 65) return "var(--warn)";
  return "var(--good)";
}

function TemperatureTile({ data, preview }: TileProps<TemperatureData>) {
  const unit = useSettings((s) => s.tempUnit);
  const d = data ?? (preview ? SAMPLE_TEMP : null);
  const pct = d?.primary_c !== null && d?.primary_c !== undefined ? Math.min(1, Math.max(0, d.primary_c / 100)) : 0;
  const dash = 113;

  return (
    <Tile width={2.95} className="temp-tile">
      <div className="temp-tile__gauge">
        <svg viewBox="0 0 100 62" className="temp-tile__arc" aria-hidden="true">
          <path d="M14 54 A36 36 0 1 1 86 54" fill="none" stroke="var(--track)" strokeWidth="8" strokeLinecap="round" />
          <path
            d="M14 54 A36 36 0 1 1 86 54"
            fill="none"
            stroke={arcColor(d?.primary_c ?? null)}
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={dash}
            strokeDashoffset={dash * (1 - pct)}
          />
        </svg>
        <span className="temp-tile__val">{d?.primary_c !== null && d?.primary_c !== undefined ? formatTemp(d.primary_c, unit) : "–"}</span>
        <span className="temp-tile__sensor">{d?.primary_name ?? "CPU"}</span>
      </div>
      <div className="temp-tile__bars">
        <div className="temp-tile__bar">
          <div className="temp-tile__barhead">
            <span>CPU</span>
            <span>{d ? `${d.cpu}%` : "–"}</span>
          </div>
          <div className="temp-tile__track">
            <div className="temp-tile__fill" style={{ width: `${d?.cpu ?? 0}%` }} />
          </div>
        </div>
        <div className="temp-tile__bar">
          <div className="temp-tile__barhead">
            <span>RAM</span>
            <span>{d ? `${d.memory}%` : "–"}</span>
          </div>
          <div className="temp-tile__track">
            <div className="temp-tile__fill" style={{ width: `${d?.memory ?? 0}%` }} />
          </div>
        </div>
      </div>
    </Tile>
  );
}

function TemperatureCard({ data }: TileProps<TemperatureData>) {
  const unit = useSettings((s) => s.tempUnit);
  const update = useSettings((s) => s.update);
  const d = data;

  return (
    <Card
      title="Temperature"
      pill={d?.primary_c !== null && d?.primary_c !== undefined ? formatTemp(d.primary_c, unit) : undefined}
      action={{ label: unit === "C" ? "°C → °F" : "°F → °C", onClick: () => update({ tempUnit: unit === "C" ? "F" : "C" }) }}
    >
      {d && d.history.length > 1 && (
        <div className="hw-spark">
          <Sparkline values={d.history} color={arcColor(d.primary_c)} />
        </div>
      )}
      {!d || d.sensors.length === 0 ? (
        <p className="hw-empty">No temperature sensors exposed by Windows.</p>
      ) : (
        <div className="hw-list">
          {d.sensors.map((s) => (
            <div key={s.name} className="hw-row">
              <span className="hw-row__name">{s.name}</span>
              <span className="hw-row__val">{formatTemp(s.temp_c, unit)}</span>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default defineWidget<TemperatureData>({
  id: "temperature",
  name: "Temperature",
  description: "CPU temperature arc gauge alongside CPU and memory bars.",
  category: "system",
  width: 2.95,
  isNew: true,
  sample: SAMPLE_TEMP,
  Tile: TemperatureTile,
  Card: TemperatureCard,
  provider: temperatureProvider,
});
