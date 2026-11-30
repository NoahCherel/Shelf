import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchInstagram,
  INSTAGRAM_SECRET,
  instagramProvider,
  SAMPLE_INSTAGRAM,
  type SocialProfile,
} from "../../providers/social";
import { BrandBadge } from "../_shared/FinanceParts";
import { makeSocialCard, SocialTile } from "../_shared/SocialParts";

const InstagramLogo = () => <BrandBadge label="IG" color="#e1306c" />;

export const InstagramCard = makeSocialCard({
  title: "Instagram",
  handleKey: "instagramHandle",
  handlePlaceholder: "@handle",
  secretId: INSTAGRAM_SECRET,
  logo: <InstagramLogo />,
  guide: "Connect your Instagram Graph API access token (Professional account).",
  fields: [{ id: INSTAGRAM_SECRET, label: "Access token", placeholder: "IGQ…", secret: true }],
  fetcher: fetchInstagram,
  provider: instagramProvider,
});

export function InstagramTile(props: TileProps<SocialProfile>) {
  return <SocialTile {...props} sample={SAMPLE_INSTAGRAM} logo={<InstagramLogo />} width={2.81} />;
}

export default defineWidget<SocialProfile>({
  id: "instagram",
  name: "Instagram",
  description: "Followers and post count via Instagram Graph API.",
  category: "social",
  width: 2.81,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_INSTAGRAM,
  Tile: InstagramTile,
  Card: InstagramCard,
  provider: instagramProvider,
});
