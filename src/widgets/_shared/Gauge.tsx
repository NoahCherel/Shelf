import { Ring } from "../../design/parts/Ring";
import "./gauge.css";

/** A ring with its number and a small label inside, as in System Stats. */
export function Gauge({ value, label }: { value: number | undefined; label: string }) {
  return (
    <Ring percent={value ?? 0} size={0.8}>
      <div className="stats__text">
        <span className="stats__value">{value ?? "–"}</span>
        <span className="stats__label">{label}</span>
      </div>
    </Ring>
  );
}
