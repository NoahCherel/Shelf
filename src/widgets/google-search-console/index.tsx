import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchGsc,
  GSC_SECRET,
  gscProvider,
  SAMPLE_GSC,
  type AnalyticsSnapshot,
} from "../../providers/analytics";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandBadge } from "../_shared/FinanceParts";

const GscLogo = () => <BrandBadge label="G" color="#4285f4" />;

function GscSiteConfig() {
  const gsc = useSettings((s) => s.gsc);
  const update = useSettings((s) => s.update);
  return (
    <div style={{ marginBottom: 8 }}>
      <input
        aria-label="Search Console site URL"
        placeholder="https://example.com/"
        value={gsc.siteUrl}
        onChange={(e) => update({ gsc: { siteUrl: e.target.value } })}
        style={{
          width: "100%",
          boxSizing: "border-box",
          background: "var(--hover)",
          border: "1px solid var(--hair)",
          borderRadius: 8,
          padding: "6px 10px",
          color: "var(--ink)",
          fontSize: 12,
        }}
      />
    </div>
  );
}

export const GscCard = makeAnalyticsCard({
  title: "Search Console",
  secretId: GSC_SECRET,
  logo: <GscLogo />,
  guide: "Enter your verified property URL and an OAuth bearer token with webmasters.readonly scope.",
  fields: [{ id: GSC_SECRET, label: "OAuth bearer token", placeholder: "ya29.…", secret: true }],
  fetcher: fetchGsc,
  provider: gscProvider,
  color: "#4285f4",
  extraConfig: () => <GscSiteConfig />,
});

export function GscTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_GSC}
      logo={<GscLogo />}
      subtitle="clicks · 7 days"
      color="#4285f4"
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "google-search-console",
  name: "Google Search Console",
  description: "7-day search clicks, impressions, CTR, and average position.",
  category: "analytics",
  width: 3.69,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_GSC,
  Tile: GscTile,
  Card: GscCard,
  provider: gscProvider,
});
