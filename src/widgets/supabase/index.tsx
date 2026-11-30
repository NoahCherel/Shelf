import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import type { AnalyticsSnapshot } from "../../providers/analytics";
import {
  fetchSupabase,
  SAMPLE_SUPABASE,
  SUPABASE_SECRET,
  supabaseProvider,
} from "../../providers/developer";
import { AnalyticsTile, makeAnalyticsCard } from "../_shared/AnalyticsParts";
import { BrandBadge } from "../_shared/FinanceParts";

const SupabaseLogo = () => <BrandBadge label="Sb" color="#3ecf8e" />;

function SupabaseProjectConfig() {
  const supabase = useSettings((s) => s.supabase);
  const update = useSettings((s) => s.update);
  return (
    <div style={{ marginBottom: 8 }}>
      <input
        aria-label="Supabase project ref"
        placeholder="Optional project ref (e.g. abcdefghij)"
        value={supabase.projectRef}
        onChange={(e) => update({ supabase: { projectRef: e.target.value } })}
        style={{
          width: "100%",
          boxSizing: "border-box",
          background: "var(--hover)",
          border: "1px solid var(--hair)",
          borderRadius: 8,
          padding: "6px 10px",
          color: "var(--ink)",
          fontSize: 12,
        }}
      />
    </div>
  );
}

export const SupabaseCard = makeAnalyticsCard({
  title: "Supabase",
  secretId: SUPABASE_SECRET,
  logo: <SupabaseLogo />,
  guide: "Create a Supabase Personal Access Token (sbp_…) to view 24h API requests and service breakdown.",
  fields: [{ id: SUPABASE_SECRET, label: "Access token", placeholder: "sbp_…", secret: true }],
  fetcher: fetchSupabase,
  provider: supabaseProvider,
  color: "#3ecf8e",
  extraConfig: () => <SupabaseProjectConfig />,
});

export function SupabaseTile(props: TileProps<AnalyticsSnapshot>) {
  return (
    <AnalyticsTile
      {...props}
      sample={SAMPLE_SUPABASE}
      logo={<SupabaseLogo />}
      subtitle="API requests · 24 hours"
      color="#3ecf8e"
      width={3.81}
    />
  );
}

export default defineWidget<AnalyticsSnapshot>({
  id: "supabase",
  name: "Supabase",
  description: "24h API requests, project status, region, and REST/Auth/Storage/Realtime breakdown.",
  category: "developer",
  width: 3.81,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_SUPABASE,
  Tile: SupabaseTile,
  Card: SupabaseCard,
  provider: supabaseProvider,
});
