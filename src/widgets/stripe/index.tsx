import { defineWidget, type TileProps } from "../../core/widget";
import { STRIPE_SAMPLE, stripeProvider, type StripeData } from "../../providers/stripe";
import { RevenueTile } from "../_shared/FinanceParts";
import { StripeCard, StripeLogo, stripeMenu } from "../_shared/StripeCard";

function StripeTile(props: TileProps<StripeData>) {
  return <RevenueTile {...props} logo={<StripeLogo />} />;
}

export default defineWidget<StripeData>({
  id: "stripe",
  name: "Stripe",
  description: "What Stripe brought in, net, over the past 30 days.",
  category: "finance",
  width: 2.35,
  sample: STRIPE_SAMPLE,
  Tile: StripeTile,
  Card: StripeCard,
  provider: stripeProvider,
  menu: stripeMenu,
});
