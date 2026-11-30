import { useEffect, useState, type ReactNode } from "react";
import { refresh, type Provider } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { invoke } from "../../core/tauri";
import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import { formatCompactCount, type SocialProfile } from "../../providers/social";
import type { ConnectField } from "./FinanceParts";
import "./social.css";

export function SocialTile({
  data,
  preview,
  sample,
  logo,
  width = 2.83,
}: TileProps<SocialProfile> & { sample: SocialProfile; logo: ReactNode; width?: number }) {
  const v = data ?? (preview ? sample : null);
  return (
    <Tile width={width} className="soc-tile">
      {logo}
      <div className="soc-tile__meta">
        <span className="soc-tile__count">{v ? formatCompactCount(v.primaryCount) : "—"}</span>
        <span className="soc-tile__sub">{v ? v.primaryLabel : "Connect"}</span>
      </div>
    </Tile>
  );
}

type HandleKey = "xHandle" | "tiktokHandle" | "youtubeHandle" | "instagramHandle";

export function makeSocialCard(spec: {
  title: string;
  handleKey: HandleKey;
  handlePlaceholder: string;
  secretId?: string;
  logo: ReactNode;
  guide: string;
  fields: ConnectField[];
  fetcher: () => Promise<SocialProfile>;
  provider: Provider<SocialProfile>;
}) {
  return function SocialCard({ data, status, error }: TileProps<SocialProfile>) {
    const [connected, setConnected] = useState(status !== "sample");
    const social = useSettings((s) => s.social);
    const update = useSettings((s) => s.update);
    useEffect(() => setConnected(status !== "sample"), [status]);

    const disconnect = () => {
      if (spec.secretId) {
        void invoke("secret_delete", { id: spec.secretId }).then(() => {
          setConnected(false);
          refresh(spec.provider);
        });
      } else {
        update({ social: { ...social, [spec.handleKey]: "" } });
        setConnected(false);
        refresh(spec.provider);
      }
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
          <input
            aria-label={`${spec.title} handle`}
            placeholder={spec.handlePlaceholder}
            value={social[spec.handleKey]}
            onChange={(e) => update({ social: { ...social, [spec.handleKey]: e.target.value } })}
            style={{
              width: "100%",
              boxSizing: "border-box",
              background: "var(--hover)",
              border: "1px solid var(--hair)",
              borderRadius: 8,
              padding: "6px 10px",
              color: "var(--ink)",
              fontSize: 12,
              marginBottom: 8,
            }}
          />
          {spec.fields.length > 0 ? (
            <ConnectCard
              guide={spec.guide}
              fields={spec.fields}
              onConnect={async () => {
                await spec.fetcher();
                refresh(spec.provider);
              }}
            />
          ) : (
            <button
              type="button"
              onClick={async () => {
                await spec.fetcher();
                refresh(spec.provider);
              }}
              style={{
                border: 0,
                background: "#0a84ff",
                color: "#fff",
                borderRadius: 8,
                padding: "7px 12px",
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Connect
            </button>
          )}
        </Card>
      );
    }

    return (
      <Card
        logo={spec.logo}
        title={`${spec.title} · ${data.handle}`}
        action={{ label: "Disconnect", onClick: disconnect, danger: true }}
      >
        {data.stats.map((s) => (
          <Row key={s.label} label={s.label} value={s.value} />
        ))}
      </Card>
    );
  };
}
