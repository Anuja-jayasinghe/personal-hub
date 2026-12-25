import { rem } from "@/lib/rem";

/**
 * A countdown ring (DESIGN.md, Other number pictures; board HVehicleForms): a circle filled for the
 * days left out of `ofDays`, with the number of days in the middle. Grey, white inside 30 days, red
 * only when late (C323).
 */
export function DaysRing({
  days,
  ofDays = 365,
  size = 70,
  label,
  bare = false,
  className = "",
}: {
  days: number;
  ofDays?: number;
  size?: number;
  label: string;
  /** Only the number inside, no "DAYS" caption and no leading dot (the Overview's cards and sheets, V.2). A late ring then shows "−N". */
  bare?: boolean;
  /** Extra classes, e.g. a smaller size on a phone (they win over the size attributes). */
  className?: string;
}) {
  // The bare ring keeps the board's proportions (Vh-page): a 64 box, a 27 radius and a 6 line.
  const stroke = bare ? (size * 6) / 64 : size >= 100 ? 8 : 6;
  const r = bare ? (size * 27) / 64 : (size - stroke) / 2 - 2;
  const c = 2 * Math.PI * r;
  const share = days <= 0 ? 0 : Math.min(1, days / ofDays);
  const dash = Math.max(days > 0 ? 4 : 0, share * c);
  const tone = days < 0 ? "var(--status-overdue)" : days <= 30 ? "var(--foreground)" : bare ? "#8a8f98" : "var(--label)";
  const shown = days < 0 ? -days : days;

  return (
    <svg width={rem(size)} height={rem(size)} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={`shrink-0 ${className}`}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--raised)" strokeWidth={stroke} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={tone}
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      {days > 0 && !bare ? <circle cx={size / 2} cy={stroke / 2 + 2} r={stroke * 0.6} fill={tone} /> : null}
      <text
        x={size / 2}
        y={size / 2 + size * (bare ? 0.095 : 0.07)}
        textAnchor="middle"
        fontSize={size * (!bare ? 0.3 : (days < 0 ? 1 : 0) + String(shown).length > 3 ? 0.22 : 0.28)}
        fontWeight={bare ? 500 : 600}
        className={`fill-foreground ${bare ? "font-mono" : "font-display"}`}
      >
        {bare && days < 0 ? `−${shown}` : shown}
      </text>
      {bare ? null : (
        <text x={size / 2} y={size / 2 + size * 0.27} textAnchor="middle" fontSize={Math.max(8, size * 0.12)} letterSpacing={1} className="fill-label font-mono">
          {days < 0 ? "LATE" : "DAYS"}
        </text>
      )}
    </svg>
  );
}
