import { defineWidget, type TileProps } from "../../core/widget";
import { DODO_SECRET, dodoProvider, fetchDodo, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";
import { BrandLogo } from "../_shared/BrandLogo";

export const DodoLogo = () => <BrandLogo brand="dodo" />;

export const DodoCard = makeRevenueCard({
  title: "Dodo Payments",
  secretId: DODO_SECRET,
  logo: <DodoLogo />,
  guide: "Create a Dodo Payments API key with Payments read access. Live and test keys are detected automatically.",
  fields: [{ id: DODO_SECRET, label: "API key", placeholder: "dodo_…", secret: true }],
  fetcher: fetchDodo,
  provider: dodoProvider,
  color: "#30d158",
});

export function DodoTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<DodoLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "dodo-payments",
  name: "Dodo Payments",
  description: "30-day net revenue and payments from Dodo Payments.",
  category: "finance",
  width: 2.35,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: DodoTile,
  Card: DodoCard,
  provider: dodoProvider,
});
