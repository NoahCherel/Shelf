import { useEffect, useState, type ReactNode } from "react";
import { refresh, type Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { compactMoney, money } from "../../providers/stripe";
import "./stat-tiles.css";
import "./stripe.css";

/** The Stripe tile's form for any payment service: 30-day net revenue, logo in the corner. */
export function RevenueTile({ data, preview, logo }: TileProps<RevenueData> & { logo: ReactNode }) {
  const v = data ?? (preview ? SAMPLE_REVENUE : null);
  return (
    <Tile width={2.35} className="st">
      <div className="st__logo">{logo}</div>
      <span className="st__amount">{v ? compactMoney(v.month30, v.currency) : "–"}</span>
      <span className="st__label">net revenue · 30 days</span>
    </Tile>
  );
}

function Change({ value }: { value: number | null }) {
  if (value === null) return null;
  const up = value >= 0;
  return <span className={up ? "sc__change" : "sc__change sc__change--down"}>{`${up ? "▲" : "▼"} ${Math.abs(value)}%`}</span>;
}

/** The Stripe Chart tile's form for any payment service: this week, its change, and 14 days. */
export function RevenueChartTile({ data, preview, logo }: TileProps<RevenueData> & { logo: ReactNode }) {
  const v = data ?? (preview ? SAMPLE_REVENUE : null);
  return (
    <Tile width={3.12} className="sc">
      <div className="sc__head">
        <div className="sc__logo">{logo}</div>
        <span className="sc__label">Net revenue</span>
        <div className="sc__numbers">
          <span className="sc__amount">{v ? compactMoney(v.week, v.currency) : "–"}</span>
          <Change value={v?.change ?? null} />
        </div>
      </div>
      <div className="sc__line">
        <Sparkline values={v?.daily ?? []} color="var(--good)" fill />
      </div>
    </Tile>
  );
}

export interface ConnectField {
  id: string;
  label: string;
  placeholder?: string;
  secret: boolean;
}

export interface RevenueCardSpec {
  title: string;
  secretId: string;
  logo: ReactNode;
  guide: string;
  fields: ConnectField[];
  fetcher: () => Promise<RevenueData>;
  provider: Provider<RevenueData>;
  color?: string;
}

export function makeRevenueCard(spec: RevenueCardSpec) {
  return function RevenueCard({ data, status, error }: TileProps<RevenueData>) {
    const [connected, setConnected] = useState(status !== "sample");
    useEffect(() => setConnected(status !== "sample"), [status]);

    const disconnect = () => {
      void invoke("secret_delete", { id: spec.secretId }).then(() => {
        setConnected(false);
        refresh(spec.provider);
      });
    };

    if (!connected || !data) {
      if (status === "error" && error) {
        return (
          <Card
            logo={spec.logo}
            title={spec.title}
            footer={error.message}
            action={{ label: "Disconnect", onClick: disconnect, danger: true }}
          />
        );
      }
      return (
        <Card logo={spec.logo} title={spec.title}>
          <ConnectCard
            guide={spec.guide}
            fields={spec.fields}
            onConnect={async () => {
              await spec.fetcher();
              refresh(spec.provider);
            }}
          />
        </Card>
      );
    }

    const row = (label: string, amount: number, count: number) => (
      <Row label={label} detail={`${count} payment${count === 1 ? "" : "s"}`} value={money(amount, data.currency)} />
    );

    return (
      <Card
        logo={spec.logo}
        title={spec.title}
        pill={data.testMode ? "Test mode" : undefined}
        footer={error?.message ?? "Net revenue in local days."}
        action={{ label: "Disconnect", onClick: disconnect, danger: true }}
      >
        {row("Today", data.today, data.payments.today)}
        {row("7 days", data.week, data.payments.week)}
        {row("30 days", data.month30, data.payments.month30)}
        <div style={{ height: 42, marginTop: 6 }}>
          <Sparkline values={data.daily} color={spec.color ?? "var(--good)"} />
        </div>
      </Card>
    );
  };
}
