import { useEffect, useState } from "react";
import { refresh } from "../../core/provider";
import { useSettings } from "../../core/settings";
import { emit, invoke } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { ConnectCard } from "../../design/parts/ConnectCard";
import { Row } from "../../design/parts/Row";
import { Tile } from "../../design/parts/Tile";
import {
  FINNHUB_SECRET,
  SAMPLE_WATCHLIST,
  stockWatchlistProvider,
  type StockQuote,
} from "../../providers/stocks";
import { StockLogo } from "../stock";
import "../stock/stocks.css";

export function StockWatchlistTile({ data, preview }: TileProps<StockQuote[]>) {
  const list = (data ?? (preview ? SAMPLE_WATCHLIST : [])).slice(0, 3);
  return (
    <Tile width={4.23} className="stkw-tile">
      {list.map((q) => {
        const pos = q.changePct >= 0;
        return (
          <div key={q.symbol} className="stkw-tile__item">
            <span className="stkw-tile__sym">{q.symbol}</span>
            <span className="stkw-tile__price">${q.price.toFixed(2)}</span>
            <span className={`stk-tile__chg ${pos ? "" : "stk-tile__chg--neg"}`}>
              {pos ? "+" : ""}
              {q.changePct.toFixed(2)}%
            </span>
          </div>
        );
      })}
    </Tile>
  );
}

export function StockWatchlistCard({ data, status, error }: TileProps<StockQuote[]>) {
  const [connected, setConnected] = useState(status !== "sample");
  const stocks = useSettings((s) => s.stocks);
  const update = useSettings((s) => s.update);
  const [draft, setDraft] = useState(stocks.watchlist.join(", "));
  useEffect(() => setConnected(status !== "sample"), [status]);

  const disconnect = () => {
    void invoke("secret_delete", { id: FINNHUB_SECRET }).then(() => {
      setConnected(false);
      refresh(stockWatchlistProvider);
    });
  };

  if (!connected || !data) {
    if (status === "error" && error) {
      return (
        <Card
          logo={<StockLogo />}
          title="Stock Watchlist"
          footer={error.message}
          action={{ label: "Disconnect", onClick: disconnect, danger: true }}
        />
      );
    }
    return (
      <Card logo={<StockLogo />} title="Stock Watchlist">
        <ConnectCard
          guide="Create a free Finnhub API key at finnhub.io to track up to 5 tickers."
          fields={[{ id: FINNHUB_SECRET, label: "Finnhub API key", placeholder: "c…", secret: true }]}
          onConnect={async () => {
            refresh(stockWatchlistProvider);
          }}
        />
      </Card>
    );
  }

  return (
    <Card
      logo={<StockLogo />}
      title="Stock Watchlist"
      action={{ label: "Disconnect", onClick: disconnect, danger: true }}
    >
      {data.map((q) => (
        <Row
          key={q.symbol}
          label={q.symbol}
          detail={`${q.changePct >= 0 ? "+" : ""}${q.changePct.toFixed(2)}%`}
          value={`$${q.price.toFixed(2)}`}
        />
      ))}
      <form
        className="stk-card__form"
        onSubmit={(e) => {
          e.preventDefault();
          const tickers = draft
            .split(/[,\s]+/)
            .map((s) => s.trim().toUpperCase())
            .filter(Boolean)
            .slice(0, 5);
          if (tickers.length > 0) {
            update({ stocks: { ...stocks, watchlist: tickers } });
            refresh(stockWatchlistProvider);
          }
        }}
      >
        <input
          className="stk-card__input"
          aria-label="Watchlist tickers"
          placeholder="AAPL, NVDA, MSFT"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
        <button type="submit" className="stk-card__btn">
          Save
        </button>
      </form>
    </Card>
  );
}

export default defineWidget<StockQuote[]>({
  id: "stock-watchlist",
  name: "Stock Watchlist",
  description: "Displays 3 tickers on the dock and up to 5 in the card.",
  category: "stocks",
  width: 4.23,
  cardWidth: 330,
  isNew: true,
  sample: SAMPLE_WATCHLIST,
  Tile: StockWatchlistTile,
  Card: StockWatchlistCard,
  provider: stockWatchlistProvider,
  menu: () => [{ label: "Edit watchlist…", onClick: () => void emit("open-request", { target: "widget:stock-watchlist" }) }],
});
