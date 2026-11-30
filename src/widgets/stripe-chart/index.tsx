import { defineWidget, type TileProps } from "../../core/widget";
import { STRIPE_SAMPLE, stripeProvider, type StripeData } from "../../providers/stripe";
import { RevenueChartTile } from "../_shared/FinanceParts";
import { StripeCard, StripeLogo, stripeMenu } from "../_shared/StripeCard";

function StripeChartTile(props: TileProps<StripeData>) {
  return <RevenueChartTile {...props} logo={<StripeLogo />} />;
}

export default defineWidget<StripeData>({
  id: "stripe-chart",
  name: "Stripe Chart",
  description: "A line chart of your Stripe revenue.",
  category: "finance",
  width: 3.12,
  sample: STRIPE_SAMPLE,
  Tile: StripeChartTile,
  Card: StripeCard,
  provider: stripeProvider,
  menu: stripeMenu,
});
