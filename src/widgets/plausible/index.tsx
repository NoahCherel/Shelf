import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchPlausible,
  PLAUSIBLE_SECRET,
  plausibleProvider,
  SAMPLE_PLAUSIBLE,
  type AnalyticsSnapshot,
} from "../../providers/analytics";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandLogo } from "../_shared/BrandLogo";

const PlausibleLogo = () => <BrandLogo brand="plausible" />;

function PlausibleDomainConfig() {
  const plausible = useSettings((s) => s.plausible);
  const update = useSettings((s) => s.update);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 8 }}>
      <input
        aria-label="Plausible site domain"
        placeholder="example.com"
        value={plausible.domain}
        onChange={(e) => update({ plausible: { ...plausible, domain: e.target.value } })}
        className="card-field"
      />
      <input
        aria-label="Plausible host"
        placeholder="https://plausible.io"
        value={plausible.host}
        onChange={(e) => update({ plausible: { ...plausible, host: e.target.value } })}
        className="card-field"
      />
    </div>
  );
}

export const PlausibleCard = makeAnalyticsCard({
  title: "Plausible",
  secretId: PLAUSIBLE_SECRET,
  logo: <PlausibleLogo />,
  guide: "Enter your site domain and a Plausible Stats API key.",
  fields: [{ id: PLAUSIBLE_SECRET, label: "Stats API key", placeholder: "plausible_…", secret: true }],
  fetcher: fetchPlausible,
  provider: plausibleProvider,
  color: "#5850ec",
  extraConfig: () => <PlausibleDomainConfig />,
});

export function PlausibleTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_PLAUSIBLE}
      logo={<PlausibleLogo />}
      subtitle="visitors · 7 days"
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "plausible",
  name: "Plausible",
  description: "7-day visitors and site metrics from Plausible Analytics.",
  category: "analytics",
  width: 3.69,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_PLAUSIBLE,
  Tile: PlausibleTile,
  Card: PlausibleCard,
  provider: plausibleProvider,
});
