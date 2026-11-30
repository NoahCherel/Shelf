import { defineWidget, type TileProps } from "../../core/widget";
import { fetchGumroad, GUMROAD_SECRET, gumroadProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";
import { BrandLogo } from "../_shared/BrandLogo";

export const GumroadLogo = () => <BrandLogo brand="gumroad" />;

export const GumroadCard = makeRevenueCard({
  title: "Gumroad",
  secretId: GUMROAD_SECRET,
  logo: <GumroadLogo />,
  guide: "Create an application access token in Gumroad Settings -> Advanced -> Applications.",
  fields: [{ id: GUMROAD_SECRET, label: "Access token", placeholder: "gum_…", secret: true }],
  fetcher: fetchGumroad,
  provider: gumroadProvider,
  color: "#ff90e8",
});

export function GumroadTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<GumroadLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "gumroad",
  name: "Gumroad",
  description: "30-day net sales (after Gumroad fees) from Gumroad.",
  category: "finance",
  width: 2.34,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: GumroadTile,
  Card: GumroadCard,
  provider: gumroadProvider,
});
