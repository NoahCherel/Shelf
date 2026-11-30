import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import {
  fetchGithubNotifications,
  GITHUB_SECRET,
  githubNotificationsProvider,
  SAMPLE_GITHUB_NOTIFICATIONS,
  type GithubNotificationsData,
} from "../../providers/github";
import { BrandBadge } from "../_shared/FinanceParts";
import "./github.css";

export const GithubLogo = () => <BrandBadge label="GH" color="#24292f" />;

export function GithubTile({ data, preview }: TileProps<GithubNotificationsData>) {
  const v = data ?? (preview ? SAMPLE_GITHUB_NOTIFICATIONS : null);
  return (
    <Tile width={2.98} className="ghn-tile">
      <div className="ghn-tile__meta">
        <span className="ghn-tile__count">{v ? v.unread : "—"}</span>
        <span className="ghn-tile__sub">{v ? `Unread · ${v.user}` : "GitHub"}</span>
      </div>
      <GithubLogo />
    </Tile>
  );
}

export function GithubNotificationsCard({ data, status, error }: TileProps<GithubNotificationsData>) {
  const [connected, setConnected] = useState(status !== "sample");
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: GITHUB_SECRET }).then(() => {
      setConnected(false);
      refresh(githubNotificationsProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<GithubLogo />}
          title="GitHub"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<GithubLogo />} title="GitHub">
        <ConnectCard
          guide="Create a GitHub personal access token (ghp_…) with notifications and read:user scopes."
          fields={[{ id: GITHUB_SECRET, label: "GitHub token", placeholder: "ghp_…", secret: true }]}
          onConnect={async () => {
            await fetchGithubNotifications();
            refresh(githubNotificationsProvider);
          }}
        />
      </Card>
    );
  }

  return (
    <Card
      logo={<GithubLogo />}
      title={`GitHub · ${data.user}`}
      action={{ label: "Disconnect", onClick: disconnect, danger: true }}
    >
      {data.items.length === 0 ? (
        <Row label="Notifications" value="All caught up" />
      ) : (
        data.items.map((item) => (
          <Row key={item.id} label={item.repo} detail={item.reason} value={item.title.slice(0, 22)} />
        ))
      )}
    </Card>
  );
}

export default defineWidget<GithubNotificationsData>({
  id: "github",
  name: "GitHub",
  description: "Unread GitHub notifications count and inbox details.",
  category: "online-mail",
  width: 2.98,
  cardWidth: 330,
  isNew: true,
  sample: SAMPLE_GITHUB_NOTIFICATIONS,
  Tile: GithubTile,
  Card: GithubNotificationsCard,
  provider: githubNotificationsProvider,
});
