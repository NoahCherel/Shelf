import type { TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import type { SystemData } from "../../providers/system";
import "./system-tiles.css";

export function SystemCard({ data }: TileProps<SystemData>) {
  const cpu = data?.cpu ?? 0;
  const mem = data?.memory ?? 0;
  const bat = data?.battery;

  return (
    <Card title="System stats" pill={bat ? `${bat.percent}%${bat.charging ? " · Charging" : ""}` : undefined}>
      <div className="syscard">
        <div className="syscard__row">
          <div className="syscard__head">
            <span>CPU usage</span>
            <strong>{data ? `${cpu}%` : "–"}</strong>
          </div>
          <div className="syscard__bar">
            <div className="syscard__fill syscard__fill--cpu" style={{ width: `${cpu}%` }} />
          </div>
        </div>
        <div className="syscard__row">
          <div className="syscard__head">
            <span>Memory</span>
            <strong>{data ? `${mem}%` : "–"}</strong>
          </div>
          <div className="syscard__bar">
            <div className="syscard__fill syscard__fill--ram" style={{ width: `${mem}%` }} />
          </div>
        </div>
        {bat && (
          <div className="syscard__row">
            <div className="syscard__head">
              <span>Battery</span>
              <strong>
                {bat.percent}%{bat.charging ? " (Charging)" : ""}
              </strong>
            </div>
            <div className="syscard__bar">
              <div className="syscard__fill syscard__fill--bat" style={{ width: `${bat.percent}%` }} />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
