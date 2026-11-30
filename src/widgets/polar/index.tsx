import { defineWidget, type TileProps } from "../../core/widget";
import { fetchPolar, POLAR_SECRET, polarProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";
import { BrandLogo } from "../_shared/BrandLogo";

export const PolarLogo = () => <BrandLogo brand="polar" />;

export const PolarCard = makeRevenueCard({
  title: "Polar",
  secretId: POLAR_SECRET,
  logo: <PolarLogo />,
  guide: "Create an organization access token in Polar with metrics:read and orders:read.",
  fields: [{ id: POLAR_SECRET, label: "Organization token", placeholder: "polar_oat_…", secret: true }],
  fetcher: fetchPolar,
  provider: polarProvider,
  color: "#0062ff",
});

export function PolarTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<PolarLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "polar",
  name: "Polar",
  description: "30-day net revenue and orders from Polar.",
  category: "finance",
  width: 2.35,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: PolarTile,
  Card: PolarCard,
  provider: polarProvider,
});
