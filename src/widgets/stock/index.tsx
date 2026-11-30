import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { emit, invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import {
  fetchSingleStock,
  FINNHUB_SECRET,
  SAMPLE_STOCK,
  stockProvider,
  type StockQuote,
} from "../../providers/stocks";
import { BrandBadge } from "../_shared/FinanceParts";
import "./stocks.css";

export const StockLogo = () => <BrandBadge label="$" color="#30d158" />;

export function StockTile({ data, preview }: TileProps<StockQuote>) {
  const q = data ?? (preview ? SAMPLE_STOCK : null);
  const pos = (q?.changePct ?? 0) >= 0;
  return (
    <Tile width={2.58} className="stk-tile">
      <div className="stk-tile__left">
        <span className="stk-tile__sym">{q?.symbol ?? "AAPL"}</span>
        <span className="stk-tile__name">{q?.name ?? "Finnhub"}</span>
      </div>
      <div className="stk-tile__right">
        <span className="stk-tile__price">{q ? `$${q.price.toFixed(2)}` : "—"}</span>
        {q && (
          <span className={`stk-tile__chg ${pos ? "" : "stk-tile__chg--neg"}`}>
            {pos ? "+" : ""}
            {q.changePct.toFixed(2)}%
          </span>
        )}
      </div>
    </Tile>
  );
}

export function StockCard({ data, status, error }: TileProps<StockQuote>) {
  const [connected, setConnected] = useState(status !== "sample");
  const stocks = useSettings((s) => s.stocks);
  const update = useSettings((s) => s.update);
  const [draft, setDraft] = useState(stocks.symbol);
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: FINNHUB_SECRET }).then(() => {
      setConnected(false);
      refresh(stockProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<StockLogo />}
          title="Stocks"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<StockLogo />} title="Stocks">
        <ConnectCard
          guide="Create a free Finnhub API key at finnhub.io to track live stock prices."
          fields={[{ id: FINNHUB_SECRET, label: "Finnhub API key", placeholder: "c…", secret: true }]}
          onConnect={async () => {
            await fetchSingleStock();
            refresh(stockProvider);
          }}
        />
      </Card>
    );
  }

  return (
    <Card
      logo={<StockLogo />}
      title={`${data.symbol} · ${data.name}`}
      action={{ label: "Disconnect", onClick: disconnect, danger: true }}
    >
      <Row label="Price" value={`$${data.price.toFixed(2)}`} />
      <Row label="Change" value={`${data.change >= 0 ? "+" : ""}${data.change.toFixed(2)} (${data.changePct.toFixed(2)}%)`} />
      <div style={{ height: 42, marginTop: 6 }}>
        <Sparkline values={data.history} color={data.changePct >= 0 ? "#30d158" : "#ff453a"} />
      </div>
      <form
        className="stk-card__form"
        onSubmit={(e) => {
          e.preventDefault();
          const sym = draft.trim().toUpperCase();
          if (sym) {
            update({ stocks: { ...stocks, symbol: sym } });
            refresh(stockProvider);
          }
        }}
      >
        <input
          className="stk-card__input"
          aria-label="Stock ticker"
          placeholder="Ticker (e.g. AAPL)"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="stk-card__btn">
          Set
        </button>
      </form>
    </Card>
  );
}

export default defineWidget<StockQuote>({
  id: "stock",
  name: "Stock",
  description: "Live stock price and daily change via Finnhub.",
  category: "stocks",
  width: 2.58,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_STOCK,
  Tile: StockTile,
  Card: StockCard,
  provider: stockProvider,
  menu: () => [{ label: "Change stock…", onClick: () => void emit("open-request", { target: "widget:stock" }) }],
});
