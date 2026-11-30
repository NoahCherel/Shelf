import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchTikTok,
  SAMPLE_TIKTOK,
  type SocialProfile,
  tiktokProvider,
} from "../../providers/social";
import { BrandBadge } from "../_shared/FinanceParts";
import { makeSocialCard, SocialTile } from "../_shared/SocialParts";

const TikTokLogo = () => <BrandBadge label="TT" color="#111111" />;

export const TikTokCard = makeSocialCard({
  title: "TikTok",
  handleKey: "tiktokHandle",
  handlePlaceholder: "@username",
  logo: <TikTokLogo />,
  guide: "Enter your public TikTok handle (refreshed hourly).",
  fields: [],
  fetcher: fetchTikTok,
  provider: tiktokProvider,
});

export function TikTokTile(props: TileProps<SocialProfile>) {
  return <SocialTile {...props} sample={SAMPLE_TIKTOK} logo={<TikTokLogo />} width={2.83} />;
}

export default defineWidget<SocialProfile>({
  id: "tiktok",
  name: "TikTok",
  description: "Followers, likes, and video count from a public TikTok profile.",
  category: "social",
  width: 2.83,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_TIKTOK,
  Tile: TikTokTile,
  Card: TikTokCard,
  provider: tiktokProvider,
});
