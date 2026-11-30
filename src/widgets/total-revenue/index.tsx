import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_TOTAL_REVENUE, totalRevenueProvider, type TotalRevenueData } from "../../providers/finance";
import { compactMoney, money } from "../../providers/stripe";
import { BrandLogo } from "../_shared/BrandLogo";
import "../_shared/stat-tiles.css";
import "./total-revenue.css";


export function TotalRevenueTile({ data, preview }: TileProps<TotalRevenueData>) {
  const goal = useSettings((s) => s.finance.monthlyGoal);
  const v = data ?? (preview ? SAMPLE_TOTAL_REVENUE : null);
  const pct = v ? Math.round((v.month30 / Math.max(1, goal)) * 100) : 0;
  return (
    <Tile width={2.65} className="st">
      <div className="st__logo">
        <BrandLogo brand="revenue" />
      </div>
      <span className="st__amount">{v ? compactMoney(v.month30, v.currency) : "–"}</span>
      <span className="st__label">{v ? `${pct}% of goal · 30 days` : "all stores · 30 days"}</span>
    </Tile>
  );
}

export function TotalRevenueCard({ data, status }: TileProps<TotalRevenueData>) {
  const goal = useSettings((s) => s.finance.monthlyGoal);
  const update = useSettings((s) => s.update);
  const finance = useSettings((s) => s.finance);
  const v = data ?? SAMPLE_TOTAL_REVENUE;
  const empty = status === "sample" || v.sources.length === 0;

  return (
    <Card
      logo={<BrandLogo brand="revenue" />}
      title="Total Revenue"
      footer={empty ? "Connect Stripe, Polar, Dodo, Shopify, Lemon Squeezy, Paddle, or Gumroad to sum live revenue." : undefined}
    >
      {empty ? (
        <p style={{ margin: "4px 0 8px", fontSize: 12, color: "var(--muted)" }}>
          No payment providers connected yet. Add any Finance widget and connect your API key.
        </p>
      ) : (
        <>
          <Row label="Today" value={money(v.today, v.currency)} />
          <Row label="7 days" value={money(v.week, v.currency)} />
          <Row label="30 days" value={money(v.month30, v.currency)} />
          {v.sources.map((s) => (
            <Row key={s.id} label={s.inTotal ? s.label : `${s.label} (not in total, no exchange rate)`} value={money(s.month30, s.currency)} />
          ))}
        </>
      )}
      <div className="trv-card__goal">
        <span>Monthly goal</span>
        <input
          type="number"
          min={1}
          aria-label="Monthly revenue goal"
          className="trv-card__input"
          value={goal}
          onChange={(e) => {
            const n = Number(e.target.value);
            if (Number.isFinite(n) && n > 0) update({ finance: { ...finance, monthlyGoal: n } });
          }}
        />
      </div>
    </Card>
  );
}

export default defineWidget<TotalRevenueData>({
  id: "total-revenue",
  name: "Total Revenue",
  description: "Aggregates 30-day revenue across all connected payment providers against your monthly goal.",
  category: "finance",
  width: 2.65,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_TOTAL_REVENUE,
  Tile: TotalRevenueTile,
  Card: TotalRevenueCard,
  provider: totalRevenueProvider,
});
