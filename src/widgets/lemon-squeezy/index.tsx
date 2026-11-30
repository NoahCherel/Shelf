import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchLemonSqueezy,
  LEMON_SECRET,
  lemonSqueezyProvider,
  SAMPLE_REVENUE,
  type RevenueData,
} from "../../providers/finance";
import { makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";
import { BrandLogo } from "../_shared/BrandLogo";

export const LemonLogo = () => <BrandLogo brand="lemon-squeezy" />;

export const LemonSqueezyCard = makeRevenueCard({
  title: "Lemon Squeezy",
  secretId: LEMON_SECRET,
  logo: <LemonLogo />,
  guide: "Create an API key in Lemon Squeezy Settings -> API. Test and live keys are detected automatically.",
  fields: [{ id: LEMON_SECRET, label: "API key", placeholder: "eyJ…", secret: true }],
  fetcher: fetchLemonSqueezy,
  provider: lemonSqueezyProvider,
  color: "#ffc233",
});

export function LemonSqueezyTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<LemonLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "lemon-squeezy",
  name: "Lemon Squeezy",
  description: "30-day net revenue (less tax and refunds) from Lemon Squeezy.",
  category: "finance",
  width: 2.34,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: LemonSqueezyTile,
  Card: LemonSqueezyCard,
  provider: lemonSqueezyProvider,
});
