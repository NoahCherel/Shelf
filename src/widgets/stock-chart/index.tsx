import { emit } from "../../core/tauri";
import { defineWidget, type TileProps } from "../../core/widget";
import { Sparkline } from "../../design/parts/Sparkline";
import { Tile } from "../../design/parts/Tile";
import { SAMPLE_STOCK, stockProvider, type StockQuote } from "../../providers/stocks";
import { StockCard } from "../stock";
import "../stock/stocks.css";

export function StockChartTile({ data, preview }: TileProps<StockQuote>) {
  const q = data ?? (preview ? SAMPLE_STOCK : null);
  const pos = (q?.changePct ?? 0) >= 0;
  return (
    <Tile width={3.04} className="stkc-tile">
      <div className="stkc-tile__head">
        <span className="stk-tile__sym">{q?.symbol ?? "AAPL"}</span>
        {q && (
          <span className={`stk-tile__chg ${pos ? "" : "stk-tile__chg--neg"}`}>
            {pos ? "+" : ""}
            {q.changePct.toFixed(2)}%
          </span>
        )}
      </div>
      <div className="stkc-tile__body">
        <span className="stk-tile__price">{q ? `$${q.price.toFixed(2)}` : "—"}</span>
        {q && (
          <div className="stkc-tile__spark">
            <Sparkline values={q.history} color={pos ? "var(--good)" : "var(--error)"} />
          </div>
        )}
      </div>
    </Tile>
  );
}

export default defineWidget<StockQuote>({
  id: "stock-chart",
  name: "Stock Chart",
  description: "Live stock price with a 30-day trend sparkline via Finnhub.",
  category: "stocks",
  width: 3.04,
  cardWidth: 310,
  isNew: true,
  sample: SAMPLE_STOCK,
  Tile: StockChartTile,
  Card: StockCard,
  provider: stockProvider,
  menu: () => [{ label: "Change stock…", onClick: () => void emit("open-request", { target: "widget:stock-chart" }) }],
});
