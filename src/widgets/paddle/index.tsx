import { defineWidget, type TileProps } from "../../core/widget";
import { fetchPaddle, PADDLE_SECRET, paddleProvider, SAMPLE_REVENUE, type RevenueData } from "../../providers/finance";
import { makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";
import { BrandLogo } from "../_shared/BrandLogo";

export const PaddleLogo = () => <BrandLogo brand="paddle" />;

export const PaddleCard = makeRevenueCard({
  title: "Paddle",
  secretId: PADDLE_SECRET,
  logo: <PaddleLogo />,
  guide: "Create a Paddle API key (pdl_live_apikey_…) with transaction.read permission. Sandbox keys are detected automatically.",
  fields: [{ id: PADDLE_SECRET, label: "API key", placeholder: "pdl_live_apikey_…", secret: true }],
  fetcher: fetchPaddle,
  provider: paddleProvider,
  color: "#3b82f6",
});

export function PaddleTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<PaddleLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "paddle",
  name: "Paddle",
  description: "30-day net revenue from completed Paddle transactions.",
  category: "finance",
  width: 2.34,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: PaddleTile,
  Card: PaddleCard,
  provider: paddleProvider,
});
