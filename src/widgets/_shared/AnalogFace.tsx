interface AnalogFaceProps {
  hour: number;
  minute: number;
  second?: number;
  variant: "classic-light" | "classic-dark" | "minimal" | "mini-day" | "mini-night";
  className?: string;
}

const NUMERALS = [
  { n: "12", x: 50, y: 23 },
  { n: "3", x: 79, y: 53.5 },
  { n: "6", x: 50, y: 83 },
  { n: "9", x: 21, y: 53.5 },
];

export function AnalogFace({ hour, minute, second = 0, variant, className }: AnalogFaceProps) {
  const isDark = variant === "classic-dark" || variant === "mini-night";
  const isClassic = variant === "classic-light" || variant === "classic-dark";
  const isMini = variant === "mini-day" || variant === "mini-night";
  const isMinimal = variant === "minimal";

  const hourAngle = ((hour % 12) + minute / 60) * 30;
  const minAngle = (minute + second / 60) * 6;
  const secAngle = second * 6;

  const faceFill = isMinimal ? "transparent" : isDark ? "#1c1c1e" : "#ffffff";
  const handMain = isMinimal ? "var(--fg)" : isDark ? "#f5f5f7" : "#1c1c1e";
  const tickColor = isMinimal ? "var(--muted)" : isDark ? "rgba(255,255,255,0.45)" : "rgba(0,0,0,0.4)";

  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      {!isMinimal && (
        <circle
          cx="50"
          cy="50"
          r="46"
          fill={faceFill}
          stroke={isDark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.1)"}
          strokeWidth="1.5"
        />
      )}

      {isClassic &&
        Array.from({ length: 60 }, (_, i) => {
          const major = i % 5 === 0;
          return (
            <line
              key={i}
              x1="50"
              y1={major ? "7" : "8.5"}
              x2="50"
              y2={major ? "13" : "11"}
              stroke={tickColor}
              strokeWidth={major ? "1.6" : "0.9"}
              strokeLinecap="round"
              transform={`rotate(${i * 6} 50 50)`}
            />
          );
        })}

      {(isMinimal || isMini) &&
        Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            x1="50"
            y1="8"
            x2="50"
            y2={isMini ? "14" : "15"}
            stroke={tickColor}
            strokeWidth={isMini ? "2.4" : "2"}
            strokeLinecap="round"
            transform={`rotate(${i * 30} 50 50)`}
          />
        ))}

      {isClassic &&
        NUMERALS.map((item) => (
          <text
            key={item.n}
            x={item.x}
            y={item.y}
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill={handMain}
          >
            {item.n}
          </text>
        ))}

      {/* Hour hand */}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="27"
        stroke={isClassic ? "#0a84ff" : handMain}
        strokeWidth={isMini ? "4.6" : "3.6"}
        strokeLinecap="round"
        transform={`rotate(${hourAngle} 50 50)`}
      />

      {/* Minute hand */}
      <line
        x1="50"
        y1="50"
        x2="50"
        y2="16"
        stroke={handMain}
        strokeWidth={isMini ? "3.4" : "2.6"}
        strokeLinecap="round"
        transform={`rotate(${minAngle} 50 50)`}
      />

      {/* Second hand */}
      {isClassic && (
        <line
          x1="50"
          y1="59"
          x2="50"
          y2="13"
          stroke="#ff453a"
          strokeWidth="1.4"
          strokeLinecap="round"
          transform={`rotate(${secAngle} 50 50)`}
        />
      )}

      <circle
        cx="50"
        cy="50"
        r={isMinimal ? "3.8" : isMini ? "4.2" : "3.2"}
        fill={isMinimal ? "#ff9f0a" : isClassic ? "#ff453a" : handMain}
      />
    </svg>
  );
}
