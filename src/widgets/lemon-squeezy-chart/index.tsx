import { defineWidget, type TileProps } from "../../core/widget";
import { lemonSqueezyProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { LemonLogo, LemonSqueezyCard } from "../lemon-squeezy";

export function LemonSqueezyChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<LemonLogo />} color="#ffc233" />;
}

export default defineWidget<RevenueData>({
  id: "lemon-squeezy-chart",
  name: "Lemon Squeezy Chart",
  description: "7-day net revenue and 14-day sparkline from Lemon Squeezy.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: LemonSqueezyChartTile,
  Card: LemonSqueezyCard,
  provider: lemonSqueezyProvider,
});
