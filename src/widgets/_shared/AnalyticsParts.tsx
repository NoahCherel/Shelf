import { useEffect, useState, type ReactNode } from "react";
import { refresh, type Provider } from "../../core/provider";
import { invoke } from "../../core/tauri";
import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import type { AnalyticsSnapshot } from "../../providers/analytics";
import type { ConnectField } from "./FinanceParts";
import "./analytics.css";

export function AnalyticsTile({
  data,
  preview,
  sample,
  logo,
  subtitle,
  width = 3.69,
}: TileProps<AnalyticsSnapshot> & {
  sample: AnalyticsSnapshot;
  logo: ReactNode;
  subtitle: string;
  width?: number;
}) {
  const v = data ?? (preview ? sample : null);
  const delta = v?.changePct ?? null;

  return (
    <Tile width={width} className="ana-tile">
      <div className="ana-tile__head">
        <span className="ana-tile__brand">
          <span className="ana-tile__logo">{logo}</span>
          <span className="ana-tile__sub">{subtitle}</span>
        </span>
        {delta != null && (
          <span className={`ana-tile__delta ${delta < 0 ? "ana-tile__delta--neg" : ""}`}>
            {delta >= 0 ? "▲" : "▼"} {Math.abs(delta)}%
          </span>
        )}
      </div>
      <div className="ana-tile__body">
        <span className="ana-tile__num">{v ? v.primaryCount.toLocaleString() : "—"}</span>
        {v && (
          <div className="ana-tile__spark">
            <Sparkline values={v.series} color="var(--accent)" />
          </div>
        )}
      </div>
    </Tile>
  );
}

export function makeAnalyticsCard(spec: {
  title: string;
  secretId: string;
  logo: ReactNode;
  guide: string;
  fields: ConnectField[];
  fetcher: () => Promise<AnalyticsSnapshot>;
  provider: Provider<AnalyticsSnapshot>;
  color: string;
  extraConfig?: () => ReactNode;
}) {
  return function AnalyticsCard({ data, status, error }: TileProps<AnalyticsSnapshot>) {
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
          {spec.extraConfig?.()}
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

    return (
      <Card
        logo={spec.logo}
        title={spec.title}
        footer={error?.message}
        action={{ label: "Disconnect", onClick: disconnect, danger: true }}
      >
        {data.metrics.map((m) => (
          <Row key={m.label} label={m.label} value={m.value} />
        ))}
        <div style={{ height: 42, marginTop: 6 }}>
          <Sparkline values={data.series} color={spec.color} />
        </div>
      </Card>
    );
  };
}
