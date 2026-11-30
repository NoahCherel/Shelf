import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import {
  fetchGithubOverview,
  GITHUB_SECRET,
  githubOverviewProvider,
  SAMPLE_GITHUB_OVERVIEW,
  type GithubOverviewData,
} from "../../providers/github";
import { GithubLogo } from "../github";
import "../github/github.css";

export function GithubOverviewTile({ data, preview }: TileProps<GithubOverviewData>) {
  const v = data ?? (preview ? SAMPLE_GITHUB_OVERVIEW : null);
  return (
    <Tile width={2.83} className="gho-tile">
      <div className="gho-tile__logo">
        <GithubLogo />
      </div>
      <div className="gho-tile__rows">
        <div className="gho-tile__row">
          <span>Unread</span>
          <strong>{v ? v.unread : "—"}</strong>
        </div>
        <div className="gho-tile__row">
          <span>PRs</span>
          <strong>{v ? v.prs : "—"}</strong>
        </div>
        <div className="gho-tile__row">
          <span>Stars</span>
          <strong>{v ? v.stars : "—"}</strong>
        </div>
      </div>
    </Tile>
  );
}

export function GithubOverviewCard({ data, status, error }: TileProps<GithubOverviewData>) {
  const [connected, setConnected] = useState(status !== "sample");
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: GITHUB_SECRET }).then(() => {
      setConnected(false);
      refresh(githubOverviewProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<GithubLogo />}
          title="GitHub Overview"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<GithubLogo />} title="GitHub Overview">
        <ConnectCard
          guide="Create a GitHub personal access token (ghp_…) with read:user and notifications scopes."
          fields={[{ id: GITHUB_SECRET, label: "GitHub token", placeholder: "ghp_…", secret: true }]}
          onConnect={async () => {
            await fetchGithubOverview();
            refresh(githubOverviewProvider);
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
      <Row label="Unread notifications" value={String(data.unread)} />
      <Row label="Open pull requests" value={String(data.prs)} />
      <Row label="Total stars" value={String(data.stars)} />
    </Card>
  );
}

export default defineWidget<GithubOverviewData>({
  id: "github-overview",
  name: "GitHub Overview",
  description: "Shows unread notifications, open pull requests, and repository stars.",
  category: "online-mail",
  width: 2.83,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_GITHUB_OVERVIEW,
  Tile: GithubOverviewTile,
  Card: GithubOverviewCard,
  provider: githubOverviewProvider,
});
