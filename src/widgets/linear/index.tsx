import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import {
  fetchLinear,
  LINEAR_SECRET,
  linearProvider,
  SAMPLE_LINEAR,
  type LinearSnapshot,
} from "../../providers/developer";
import { BrandLogo } from "../_shared/BrandLogo";

const LinearLogo = () => <BrandLogo brand="linear" />;

export function LinearTile({ data, preview }: TileProps<LinearSnapshot>) {
  const v = data ?? (preview ? SAMPLE_LINEAR : null);
  return (
    <Tile width={3.84} className="ana-tile">
      <div className="ana-tile__head">
        <span className="ana-tile__brand">
          <span className="ana-tile__logo">
            <LinearLogo />
          </span>
          <span className="ana-tile__sub">
            {v ? `assigned · ${v.inProgress} in progress` : "Linear"}
          </span>
        </span>
      </div>
      <div className="ana-tile__body">
        <span className="ana-tile__num">{v ? v.assigned : "—"}</span>
        {v && (
          <div className="ana-tile__spark">
            <Sparkline values={v.wave} color="var(--accent)" />
          </div>
        )}
      </div>
    </Tile>
  );
}

export function LinearCard({ data, status, error }: TileProps<LinearSnapshot>) {
  const [connected, setConnected] = useState(status !== "sample");
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: LINEAR_SECRET }).then(() => {
      setConnected(false);
      refresh(linearProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<LinearLogo />}
          title="Linear"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<LinearLogo />} title="Linear">
        <ConnectCard
          guide="Create a personal API key (lin_api_…) in Linear Settings -> Security & access."
          fields={[{ id: LINEAR_SECRET, label: "Personal API key", placeholder: "lin_api_…", secret: true }]}
          onConnect={async () => {
            await fetchLinear();
            refresh(linearProvider);
          }}
        />
      </Card>
    );
  }

  return (
    <Card
      logo={<LinearLogo />}
      title="Linear"
      action={{ label: "Disconnect", onClick: disconnect, danger: true }}
    >
      <Row label="To do" value={String(data.todo)} />
      <Row label="Backlog" value={String(data.backlog)} />
      <Row label="Overdue" value={String(data.overdue)} />
      <Row label="Due this week" value={String(data.dueThisWeek)} />
      <Row label="Urgent" value={String(data.urgent)} />
      <Row label="Done in 7 days" value={String(data.done7d)} />
      <div style={{ height: 42, marginTop: 6 }}>
        <Sparkline values={data.wave} color="#5e6ad2" />
      </div>
    </Card>
  );
}

export default defineWidget<LinearSnapshot>({
  id: "linear",
  name: "Linear",
  description: "Assigned issues, in-progress count, and 7-day completion wave from Linear.",
  category: "developer",
  width: 3.84,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_LINEAR,
  Tile: LinearTile,
  Card: LinearCard,
  provider: linearProvider,
});
