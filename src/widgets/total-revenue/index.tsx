import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_TOTAL_REVENUE, totalRevenueProvider, type TotalRevenueData } from "../../providers/finance";
import { money } from "../../providers/stripe";
import { BrandBadge } from "../_shared/FinanceParts";
import "./total-revenue.css";

function monthPacePct(now = new Date()): number {
  const days = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return Math.round((now.getDate() / days) * 100);
}

export function TotalRevenueTile({ data, preview }: TileProps<TotalRevenueData>) {
  const goal = useSettings((s) => s.finance.monthlyGoal);
  const v = data ?? (preview ? SAMPLE_TOTAL_REVENUE : null);
  const pct = v ? Math.min(999, Math.round((v.month30 / Math.max(1, goal)) * 100)) : 0;
  const clamped = Math.min(100, Math.max(0, pct));
  const r = 16;
  const c = 2 * Math.PI * r;
  const dash = c - (clamped / 100) * c;
  const monthName = new Date().toLocaleDateString("en-US", { month: "short" });

  return (
    <Tile width={2.65} className="trv-tile">
      <div className="trv-tile__ring">
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="20" cy="20" r={r} fill="none" stroke="rgba(48,209,88,0.22)" strokeWidth="4" />
          <circle
            cx="20"
            cy="20"
            r={r}
            fill="none"
            stroke="#30d158"
            strokeWidth="4"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={dash}
          />
        </svg>
        <span className="trv-tile__pct">{pct}%</span>
      </div>
      <div className="trv-tile__meta">
        <span className="trv-tile__total">{v ? money(v.month30, v.currency) : "—"}</span>
        <span className="trv-tile__sub">
          of {money(goal, v?.currency ?? "USD")} · {monthName} {monthPacePct()}%
        </span>
      </div>
    </Tile>
  );
}

export function TotalRevenueCard({ data }: TileProps<TotalRevenueData>) {
  const goal = useSettings((s) => s.finance.monthlyGoal);
  const update = useSettings((s) => s.update);
  const finance = useSettings((s) => s.finance);
  const v = data ?? SAMPLE_TOTAL_REVENUE;

  return (
    <Card logo={<BrandBadge label="$" color="#30d158" />} title="Total Revenue">
      <Row label="Today" value={money(v.today, v.currency)} />
      <Row label="7 days" value={money(v.week, v.currency)} />
      <Row label="30 days" value={money(v.month30, v.currency)} />
      {v.sources.map((s) => (
        <Row key={s.id} label={s.label} value={money(s.month30, s.currency)} />
      ))}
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
