import { defineWidget, type TileProps } from "../../core/widget";
import type { AnalyticsSnapshot } from "../../providers/analytics";
import { fetchResend, RESEND_SECRET, resendProvider, SAMPLE_RESEND } from "../../providers/developer";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandBadge } from "../_shared/FinanceParts";

const ResendLogo = () => <BrandBadge label="R" color="#111111" />;

export const ResendCard = makeAnalyticsCard({
  title: "Resend",
  secretId: RESEND_SECRET,
  logo: <ResendLogo />,
  guide: "Create an API key (re_…) in Resend to view sent emails, delivery, opens, bounces, and domains.",
  fields: [{ id: RESEND_SECRET, label: "API key", placeholder: "re_…", secret: true }],
  fetcher: fetchResend,
  provider: resendProvider,
  color: "#111111",
});

export function ResendTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_RESEND}
      logo={<ResendLogo />}
      subtitle="emails · 7 days"
      color="#30d158"
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "resend",
  name: "Resend",
  description: "7-day emails sent, delivery rates, bounces, and verified domains.",
  category: "developer",
  width: 3.69,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_RESEND,
  Tile: ResendTile,
  Card: ResendCard,
  provider: resendProvider,
});
