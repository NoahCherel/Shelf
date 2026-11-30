import { defineWidget, type TileProps } from "../../core/widget";
import { gumroadProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { GumroadCard, GumroadLogo } from "../gumroad";

export function GumroadChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<GumroadLogo />} color="#ff90e8" />;
}

export default defineWidget<RevenueData>({
  id: "gumroad-chart",
  name: "Gumroad Chart",
  description: "7-day net sales and 14-day sparkline from Gumroad.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: GumroadChartTile,
  Card: GumroadCard,
  provider: gumroadProvider,
});
