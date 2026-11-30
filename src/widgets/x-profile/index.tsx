import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchXProfile,
  SAMPLE_X,
  type SocialProfile,
  X_SECRET,
  xProfileProvider,
} from "../../providers/social";
import { BrandBadge } from "../_shared/FinanceParts";
import { makeSocialCard, SocialTile } from "../_shared/SocialParts";

const XLogo = () => <BrandBadge label="𝕏" color="#111111" />;

export const XProfileCard = makeSocialCard({
  title: "X Profile",
  handleKey: "xHandle",
  handlePlaceholder: "@username",
  secretId: X_SECRET,
  logo: <XLogo />,
  guide: "Enter your X username and an X API v2 Bearer token (users.read).",
  fields: [{ id: X_SECRET, label: "Bearer token", placeholder: "AAAA…", secret: true }],
  fetcher: fetchXProfile,
  provider: xProfileProvider,
});

export function XProfileTile(props: TileProps<SocialProfile>) {
  return <SocialTile {...props} sample={SAMPLE_X} logo={<XLogo />} width={2.83} />;
}

export default defineWidget<SocialProfile>({
  id: "x-profile",
  name: "X Profile",
  description: "Followers, following, and post count from your X profile.",
  category: "social",
  width: 2.83,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_X,
  Tile: XProfileTile,
  Card: XProfileCard,
  provider: xProfileProvider,
});
