import { defineWidget, type TileProps } from "../../core/widget";
import {
  DUB_SECRET,
  dubProvider,
  fetchDub,
  SAMPLE_DUB,
  type AnalyticsSnapshot,
} from "../../providers/analytics";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandBadge } from "../_shared/FinanceParts";

const DubLogo = () => <BrandBadge label="d" color="#111111" />;

export const DubCard = makeAnalyticsCard({
  title: "Dub",
  secretId: DUB_SECRET,
  logo: <DubLogo />,
  guide: "Create a read-only API key (dub_…) in Dub workspace settings.",
  fields: [{ id: DUB_SECRET, label: "API key", placeholder: "dub_…", secret: true }],
  fetcher: fetchDub,
  provider: dubProvider,
  color: "#0a84ff",
});

export function DubTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_DUB}
      logo={<DubLogo />}
      subtitle="clicks · 7 days"
      color="#0a84ff"
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "dub",
  name: "Dub",
  description: "7-day link clicks, leads, and sales from Dub.",
  category: "analytics",
  width: 3.69,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_DUB,
  Tile: DubTile,
  Card: DubCard,
  provider: dubProvider,
});
