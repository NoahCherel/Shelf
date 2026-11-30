import { useSettings } from "../../core/settings";
import { defineWidget, type TileProps } from "../../core/widget";
import { Tile } from "../../design/parts/Tile";
import { dateParts, minuteProvider, timeParts } from "../../providers/clock";
import { DateCard } from "../_shared/DateCard";
import "../_shared/clocks-shared.css";

// Segments a..g: top, top-right, bottom-right, bottom, bottom-left, top-left, middle
const DIGIT_SEGMENTS: Record<string, number[]> = {
  "0": [1, 1, 1, 1, 1, 1, 0],
  "1": [0, 1, 1, 0, 0, 0, 0],
  "2": [1, 1, 0, 1, 1, 0, 1],
  "3": [1, 1, 1, 1, 0, 0, 1],
  "4": [0, 1, 1, 0, 0, 1, 1],
  "5": [1, 0, 1, 1, 0, 1, 1],
  "6": [1, 0, 1, 1, 1, 1, 1],
  "7": [1, 1, 1, 0, 0, 0, 0],
  "8": [1, 1, 1, 1, 1, 1, 1],
  "9": [1, 1, 1, 1, 0, 1, 1],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

const SEGMENT_PATHS = [
  "M3 1.5h10", // a
  "M14.5 3v8.5", // b
  "M14.5 14.5V23", // c
  "M3 24.5h10", // d
  "M1.5 14.5V23", // e
  "M1.5 3v8.5", // f
  "M3 13h10", // g
];

function SevenSegDigit({ char, x }: { char: string; x: number }) {
  const mask = DIGIT_SEGMENTS[char] ?? DIGIT_SEGMENTS[" "];
  return (
    <g transform={`translate(${x} 0)`}>
      {SEGMENT_PATHS.map((d, i) => (
        <path
          key={i}
          d={d}
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          opacity={mask[i] ? 1 : 0.12}
        />
      ))}
    </g>
  );
}

function SegmentClockTile({ data }: TileProps<number>) {
  const hour24 = useSettings((s) => s.hour24);
  const now = data ?? Date.now();
  const t = timeParts(now, hour24);
  const d = dateParts(now);
  const [hRaw, mRaw] = t.time.split(":");
  const chars = [...hRaw.padStart(2, " "), ...mRaw];

  return (
    <Tile width={2.68} className="segment-clock">
      <div className="segment-clock__meta">
        <span className="segment-clock__pill">{d.weekdayShort.toUpperCase()}</span>
        <span className="segment-clock__date">
          {d.month} {d.day}
        </span>
      </div>
      <svg viewBox="0 0 92 26" className="segment-clock__svg" aria-label={t.time}>
        <SevenSegDigit char={chars[0]} x={0} />
        <SevenSegDigit char={chars[1]} x={20} />
        <circle cx="44" cy="8.5" r="1.8" fill="currentColor" />
        <circle cx="44" cy="17.5" r="1.8" fill="currentColor" />
        <SevenSegDigit char={chars[2]} x={52} />
        <SevenSegDigit char={chars[3]} x={72} />
      </svg>
    </Tile>
  );
}

export default defineWidget<number>({
  id: "segment-clock",
  name: "Segment Clock",
  description: "Seven-segment digital clock with weekday pill and date.",
  category: "clocks",
  width: 2.68,
  isNew: true,
  sample: new Date(2026, 9, 18, 17, 43).getTime(),
  Tile: SegmentClockTile,
  Card: DateCard,
  provider: minuteProvider,
});
