import { defineWidget, type TileProps } from "../../core/widget";
import { polarProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { PolarCard, PolarLogo } from "../polar";

export function PolarChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<PolarLogo />} color="#0062ff" />;
}

export default defineWidget<RevenueData>({
  id: "polar-chart",
  name: "Polar Chart",
  description: "7-day net revenue and 14-day sparkline from Polar.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: PolarChartTile,
  Card: PolarCard,
  provider: polarProvider,
});
