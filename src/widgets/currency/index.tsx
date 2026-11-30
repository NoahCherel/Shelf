import { useMemo, useState } from "react";
import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Card } from "../../design/parts/Card";
import { Tile } from "../../design/parts/Tile";
import { currencyProvider, SAMPLE_RATES, searchCurrencies, type CurrencyRates } from "../../providers/currency";
import "./currency.css";

function convert(amount: number, rates: CurrencyRates | null, to: string): string {
  const rate = rates?.rates[to];
  if (rate === undefined) return "–";
  const val = amount * rate;
  return val >= 100 ? val.toFixed(0) : val.toFixed(2);
}

function CurrencyTile({ data, preview }: TileProps<CurrencyRates>) {
  const cur = useSettings((s) => s.currency);
  const update = useSettings((s) => s.update);
  const rates = data ?? (preview ? SAMPLE_RATES : null);
  const out = convert(cur.amount, rates, cur.to);

  return (
    <Tile width={3.57} className="cur-tile">
      <div className="cur-tile__vals">
        <span className="cur-tile__from">
          {cur.amount} {cur.from}
        </span>
        <span className="cur-tile__to">
          {out} {cur.to}
        </span>
      </div>
      <div className="cur-tile__pills" onClick={(e) => e.stopPropagation()}>
        <span className="cur-tile__pill">{cur.from}</span>
        <button
          type="button"
          className="cur-tile__swap"
          aria-label="Swap currencies"
          onClick={() => !preview && update({ currency: { ...cur, from: cur.to, to: cur.from } })}
        >
          ⇄
        </button>
        <span className="cur-tile__pill">{cur.to}</span>
      </div>
    </Tile>
  );
}

function CurrencyCard({ data }: TileProps<CurrencyRates>) {
  const cur = useSettings((s) => s.currency);
  const update = useSettings((s) => s.update);
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => searchCurrencies(query), [query]);
  const out = convert(cur.amount, data, cur.to);
  const rate = data?.rates[cur.to];

  return (
    <Card title="Currency" pill={rate ? `1 ${cur.from} = ${rate.toFixed(4)} ${cur.to}` : undefined}>
      <div className="cur-card">
        <div className="cur-card__row">
          <input
            type="number"
            className="cur-card__amount"
            aria-label="Amount"
            min={0}
            value={cur.amount}
            onChange={(e) => update({ currency: { ...cur, amount: Math.max(0, Number(e.target.value) || 0) } })}
          />
          <button
            type="button"
            className="cur-card__swap"
            aria-label="Swap currencies"
            onClick={() => update({ currency: { ...cur, from: cur.to, to: cur.from } })}
          >
            ⇄
          </button>
          <div className="cur-card__result">
            {out} {cur.to}
          </div>
        </div>
        <input
          className="cur-card__search"
          aria-label="Search currency"
          placeholder="Search currency or country…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="cur-card__selects">
          <select
            className="cur-card__select"
            aria-label="From currency"
            value={cur.from}
            onChange={(e) => update({ currency: { ...cur, from: e.target.value } })}
          >
            {filtered.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
          <select
            className="cur-card__select"
            aria-label="To currency"
            value={cur.to}
            onChange={(e) => update({ currency: { ...cur, to: e.target.value } })}
          >
            {filtered.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code} — {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </Card>
  );
}

export default defineWidget<CurrencyRates>({
  id: "currency",
  name: "Currency",
  description: "Live currency converter across 150+ currencies.",
  category: "productivity",
  width: 3.57,
  cardWidth: 340,
  isNew: true,
  sample: SAMPLE_RATES,
  Tile: CurrencyTile,
  Card: CurrencyCard,
  provider: currencyProvider,
});
