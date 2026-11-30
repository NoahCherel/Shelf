import { defineWidget, type TileProps } from "../../core/widget";
import { paddleProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { PaddleCard, PaddleLogo } from "../paddle";

export function PaddleChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<PaddleLogo />} color="#3b82f6" />;
}

export default defineWidget<RevenueData>({
  id: "paddle-chart",
  name: "Paddle Chart",
  description: "7-day net revenue and 14-day sparkline from Paddle.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: PaddleChartTile,
  Card: PaddleCard,
  provider: paddleProvider,
});
