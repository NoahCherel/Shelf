import { defineWidget, type TileProps } from "../../core/widget";
import {
  DATAFAST_SECRET,
  datafastProvider,
  fetchDatafast,
  SAMPLE_DATAFAST,
  type AnalyticsSnapshot,
} from "../../providers/analytics";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandBadge } from "../_shared/FinanceParts";

const DatafastLogo = () => <BrandBadge label="DF" color="#ff6b2c" />;

export const DatafastCard = makeAnalyticsCard({
  title: "DataFast",
  secretId: DATAFAST_SECRET,
  logo: <DatafastLogo />,
  guide: "Paste your DataFast website API key (df_…).",
  fields: [{ id: DATAFAST_SECRET, label: "Website key", placeholder: "df_…", secret: true }],
  fetcher: fetchDatafast,
  provider: datafastProvider,
  color: "#ff6b2c",
});

export function DatafastTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_DATAFAST}
      logo={<DatafastLogo />}
      subtitle="Visitors · 7 days"
      color="#ff6b2c"
      width={3.12}
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "datafast-chart",
  name: "DataFast Chart",
  description: "7-day visitors, change, and 14-day trend from DataFast.",
  category: "analytics",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_DATAFAST,
  Tile: DatafastTile,
  Card: DatafastCard,
  provider: datafastProvider,
});
