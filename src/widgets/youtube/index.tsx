import { defineWidget, type TileProps } from "../../core/widget";
import {
  fetchYouTube,
  SAMPLE_YOUTUBE,
  type SocialProfile,
  YOUTUBE_SECRET,
  youtubeProvider,
} from "../../providers/social";
import { BrandBadge } from "../_shared/FinanceParts";
import { makeSocialCard, SocialTile } from "../_shared/SocialParts";

const YouTubeLogo = () => <BrandBadge label="YT" color="#ff0000" />;

export const YouTubeCard = makeSocialCard({
  title: "YouTube",
  handleKey: "youtubeHandle",
  handlePlaceholder: "@yourchannel",
  secretId: YOUTUBE_SECRET,
  logo: <YouTubeLogo />,
  guide: "Enter your channel @handle and a YouTube Data API v3 key (AIza…).",
  fields: [{ id: YOUTUBE_SECRET, label: "YouTube API key", placeholder: "AIza…", secret: true }],
  fetcher: fetchYouTube,
  provider: youtubeProvider,
});

export function YouTubeTile(props: TileProps<SocialProfile>) {
  return <SocialTile {...props} sample={SAMPLE_YOUTUBE} logo={<YouTubeLogo />} width={2.83} />;
}

export default defineWidget<SocialProfile>({
  id: "youtube",
  name: "YouTube",
  description: "Subscribers, videos, and total views via YouTube Data API v3.",
  category: "social",
  width: 2.83,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_YOUTUBE,
  Tile: YouTubeTile,
  Card: YouTubeCard,
  provider: youtubeProvider,
});
