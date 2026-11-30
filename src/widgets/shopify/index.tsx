import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { fetchShopify, SAMPLE_REVENUE, SHOPIFY_SECRET, shopifyProvider, type RevenueData } from "../../providers/finance";
import { BrandBadge, makeRevenueCard, RevenueTile } from "../_shared/FinanceParts";

export const ShopifyLogo = () => <BrandBadge label="S" color="#95bf47" />;

const BaseShopifyCard = makeRevenueCard({
  title: "Shopify",
  secretId: SHOPIFY_SECRET,
  logo: <ShopifyLogo />,
  guide: "Enter your store domain below and an Admin API token (shpat_…) with read_orders scope.",
  fields: [{ id: SHOPIFY_SECRET, label: "Admin API token", placeholder: "shpat_…", secret: true }],
  fetcher: fetchShopify,
  provider: shopifyProvider,
  color: "#95bf47",
});

export function ShopifyCard(props: TileProps<RevenueData>) {
  const finance = useSettings((s) => s.finance);
  const update = useSettings((s) => s.update);
  return (
    <div>
      {props.status === "sample" && (
        <div style={{ padding: "10px 14px 0" }}>
          <input
            aria-label="Shopify store domain"
            placeholder="my-store.myshopify.com"
            value={finance.shopifyStore}
            onChange={(e) => update({ finance: { ...finance, shopifyStore: e.target.value } })}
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
      )}
      <BaseShopifyCard {...props} />
    </div>
  );
}

export function ShopifyTile(props: TileProps<RevenueData>) {
  return <RevenueTile {...props} logo={<ShopifyLogo />} />;
}

export default defineWidget<RevenueData>({
  id: "shopify",
  name: "Shopify",
  description: "30-day net sales and orders from your Shopify store.",
  category: "finance",
  width: 2.34,
  cardWidth: 320,
  isNew: true,
  sample: SAMPLE_REVENUE,
  Tile: ShopifyTile,
  Card: ShopifyCard,
  provider: shopifyProvider,
});
