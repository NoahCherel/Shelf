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
import { money } from "../../providers/stripe";
import "./finance.css";
import "./stripe.css";

export function BrandBadge({ label, color }: { label: string; color: string }) {
  return (
    <span className="fin-logo" style={{ background: color }} aria-hidden="true">
      {label}
    </span>
  );
}

export function RevenueTile({
  data,
  preview,
  logo,
}: TileProps<RevenueData> & { logo: ReactNode }) {
  const v = data ?? (preview ? SAMPLE_REVENUE : null);
  return (
    <Tile width={2.35} className="stripe">
      <div className="stripe__body">
        <span className="stripe__amount">{v ? money(v.month30, v.currency) : "—"}</span>
        <span className="stripe__label">net revenue · 30 days</span>
      </div>
      {logo}
    </Tile>
  );
}

export function RevenueChartTile({
  data,
  preview,
  logo,
  color = "#30d158",
}: TileProps<RevenueData> & { logo: ReactNode; color?: string }) {
  const v = data ?? (preview ? SAMPLE_REVENUE : null);
  const delta = v?.change;
  return (
    <Tile width={3.12} className="fin-chart-tile">
      <div className="fin-chart-tile__head">
        <span className="fin-chart-tile__brand">
          {logo}
          <span className="fin-chart-tile__title">Net revenue</span>
        </span>
        {delta != null && (
          <span className={`fin-chart-tile__delta ${delta < 0 ? "fin-chart-tile__delta--neg" : ""}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="fin-chart-tile__body">
        <span className="fin-chart-tile__amount">{v ? money(v.week, v.currency) : "—"}</span>
        {v && (
          <div className="fin-chart-tile__spark">
            <Sparkline values={v.daily} color={color} />
          </div>
        )}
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
          <Sparkline values={data.daily} color={spec.color ?? "#30d158"} />
        </div>
      </Card>
    );
  };
}
