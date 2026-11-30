import { defineWidget, type TileProps } from "../../core/widget";
import {
  DUB_SECRET,
  dubProvider,
  fetchDub,
  SAMPLE_DUB,
  type AnalyticsSnapshot,
} from "../../providers/analytics";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandLogo } from "../_shared/BrandLogo";

const DubLogo = () => <BrandLogo brand="dub" />;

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
