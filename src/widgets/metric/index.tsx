import { refresh } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import { metricProvider, SAMPLE_METRIC, type MetricData } from "../../providers/online";
import { BrandLogo } from "../_shared/BrandLogo";
import "./metric.css";

const MetricLogo = ({ label }: { label?: string }) => <BrandLogo brand={!label || label.startsWith("BTC") ? "bitcoin" : "stock"} />;

export function MetricTile({ data, preview }: TileProps<MetricData>) {
  const v = data ?? (preview ? SAMPLE_METRIC : null);
  const delta = v?.changePct ?? null;
  const priceText = v
    ? v.price >= 100
      ? `$${Math.round(v.price).toLocaleString()}`
      : `$${v.price.toFixed(2)}`
    : "—";

  return (
    <Tile width={3.21} className="met-tile">
      <div className="met-tile__head">
        <span className="met-tile__brand">
          <span className="met-tile__logo">
            <MetricLogo label={v?.label} />
          </span>
          <span className="met-tile__label">{v?.label ?? "BTC / USD"}</span>
        </span>
        {delta != null && (
          <span className={`met-tile__pill ${delta < 0 ? "met-tile__pill--neg" : ""}`}>
            {delta >= 0 ? "+" : ""}
            {delta.toFixed(1)}%
          </span>
        )}
      </div>
      <div className="met-tile__price">{priceText}</div>
    </Tile>
  );
}

export function MetricCard({ data }: TileProps<MetricData>) {
  const metric = useSettings((s) => s.metric);
  const update = useSettings((s) => s.update);
  const v = data ?? SAMPLE_METRIC;

  return (
    <Card logo={<MetricLogo />} title="Metric">
      <Row label="Pair" value={v.label} />
      <Row label="Price" value={`$${v.price.toLocaleString()}`} />
      <div className="met-card__presets" style={{ marginTop: 8 }}>
        {["BTC", "ETH", "SOL", "DOGE"].map((sym) => (
          <button
            key={sym}
            type="button"
            className={`met-card__chip ${metric.symbol === sym && !metric.customUrl ? "met-card__chip--on" : ""}`}
            onClick={() => {
              update({ metric: { symbol: sym, customUrl: "" } });
              refresh(metricProvider);
            }}
          >
            {sym}
          </button>
        ))}
      </div>
      <input
        aria-label="Custom metric JSON URL"
        className="met-card__input"
        placeholder="Optional custom JSON endpoint…"
        value={metric.customUrl}
        onChange={(e) => update({ metric: { ...metric, customUrl: e.target.value } })}
      />
    </Card>
  );
}

export default defineWidget<MetricData>({
  id: "metric",
  name: "Metric",
  description: "Live crypto or custom JSON metric price and 24h change.",
  category: "online-mail",
  width: 3.21,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_METRIC,
  Tile: MetricTile,
  Card: MetricCard,
  provider: metricProvider,
});
