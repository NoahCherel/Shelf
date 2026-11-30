import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { formatBytesPerSec, networkProvider, type NetworkData } from "../../providers/hardware";
import "../_shared/system-tiles.css";

const SAMPLE_NET: NetworkData = {
  down_bps: 12_800_000,
  up_bps: 1_900_000,
  interface: "Wi-Fi",
  downHistory: [2e6, 5e6, 4e6, 9e6, 12.8e6, 8e6, 11e6, 12.8e6],
  upHistory: [0.4e6, 0.8e6, 0.6e6, 1.4e6, 1.9e6, 1.2e6, 1.5e6, 1.9e6],
};

function pointsFor(values: number[], maxVal: number, w: number, h: number): string {
  if (values.length === 0) return "";
  if (values.length === 1) return `0,${h} ${w},${h}`;
  return values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * w;
      const y = h - Math.min(1, v / maxVal) * (h - 4) - 2;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
}

function NetworkTile({ data, preview }: TileProps<NetworkData>) {
  const d = data ?? (preview ? SAMPLE_NET : null);
  const maxVal = Math.max(1024, ...(d?.downHistory ?? []), ...(d?.upHistory ?? []));

  return (
    <Tile width={2.96} className="net-tile">
      <div className="net-tile__speeds">
        <div className="net-tile__row">
          <span className="net-tile__arrow net-tile__arrow--down">↓</span>
          <span className="net-tile__val">{d ? formatBytesPerSec(d.down_bps) : "–"}</span>
        </div>
        <div className="net-tile__row">
          <span className="net-tile__arrow net-tile__arrow--up">↑</span>
          <span className="net-tile__val">{d ? formatBytesPerSec(d.up_bps) : "–"}</span>
        </div>
      </div>
      <svg viewBox="0 0 80 34" className="net-tile__chart" aria-hidden="true">
        {d && (
          <>
            <polyline fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pointsFor(d.downHistory, maxVal, 80, 34)} />
            <polyline fill="none" stroke="#bf5af2" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" points={pointsFor(d.upHistory, maxVal, 80, 34)} />
          </>
        )}
      </svg>
    </Tile>
  );
}

function NetworkCard({ data }: TileProps<NetworkData>) {
  const d = data;
  const peakDown = d?.downHistory.length ? Math.max(...d.downHistory) : 0;
  const peakUp = d?.upHistory.length ? Math.max(...d.upHistory) : 0;
  return (
    <Card title="Network" pill={d?.interface}>
      <div className="hw-list">
        <div className="hw-row">
          <span className="hw-row__name">↓ Download</span>
          <span className="hw-row__val">{d ? formatBytesPerSec(d.down_bps) : "–"}</span>
        </div>
        <div className="hw-row">
          <span className="hw-row__name">↑ Upload</span>
          <span className="hw-row__val">{d ? formatBytesPerSec(d.up_bps) : "–"}</span>
        </div>
        <div className="hw-row">
          <span className="hw-row__name">Peak ↓ / ↑</span>
          <span className="hw-row__val">
            {formatBytesPerSec(peakDown)} / {formatBytesPerSec(peakUp)}
          </span>
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<NetworkData>({
  id: "network",
  name: "Network",
  description: "Live download/upload speeds with dual-colour scrolling graph.",
  category: "system",
  width: 2.96,
  isNew: true,
  sample: SAMPLE_NET,
  Tile: NetworkTile,
  Card: NetworkCard,
  provider: networkProvider,
});
