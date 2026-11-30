import { defineWidget, type TileProps } from "../../core/widget";
import { SAMPLE_REVENUE, shopifyProvider, type RevenueData } from "../../providers/finance";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { ShopifyCard, ShopifyLogo } from "../shopify";

export function ShopifyChartTile(props: TileProps<RevenueData>) {
  return <RevenueChartTile {...props} logo={<ShopifyLogo />} color="#95bf47" />;
}

export default defineWidget<RevenueData>({
  id: "shopify-chart",
  name: "Shopify Chart",
  description: "7-day net sales and 14-day sparkline from Shopify.",
  category: "finance",
  width: 3.12,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: ShopifyChartTile,
  Card: ShopifyCard,
  provider: shopifyProvider,
});
