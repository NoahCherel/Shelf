import { defineWidget, type TileProps } from "../../core/widget";
import { dodoProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { DodoCard, DodoLogo } from "../dodo-payments";

export function DodoChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<DodoLogo />} color="#30d158" />;
}

export default defineWidget<RevenueData>({
  id: "dodo-chart",
  name: "Dodo Chart",
  description: "7-day net revenue and 14-day sparkline from Dodo Payments.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: DodoChartTile,
  Card: DodoCard,
  provider: dodoProvider,
});
