import { Slot } from "@/components/shared/slot";

/**
 * The drawn meter while its figures are on their way (board Sk, C349): the same box, windows, disc and register in the
 * same places (`DrawnMeter`), and a grey bar for each thing that is not known yet.
 */
export function MeterShape({ large = false }: { /** As on the Electricity page (C405). */ large?: boolean }) {
  return (
    <div aria-hidden className={`@container relative mx-auto w-full max-w-[21.875rem] ${large ? "md:max-w-[31rem]" : ""}`}>
      <svg viewBox="0 0 330 330" className="w-full">
        <path d="M165 0V36" fill="none" stroke="#2E2E2E" strokeWidth={3} className="hub-meter-wire" />
        <rect x={12} y={36} width={306} height={268} rx={24} fill="var(--card)" stroke="var(--input)" strokeWidth={1.2} />
        <circle cx={165} cy={36} r={4.5} fill="var(--quiet)" />
        {[95, 143, 191].map((x) => (
          <rect key={x} x={x} y={68} width={44} height={56} rx={4} fill="#101010" stroke="var(--input)" />
        ))}
        <text x={165} y={140} fontSize={11} textAnchor="middle" className="font-mono" fill="var(--muted-foreground)">
          kWh used this cycle
        </text>
        <path d="M55 180V192A110 26 0 0 0 275 192V180" fill="#141414" stroke="var(--quiet)" strokeWidth={1.6} />
        <ellipse cx={165} cy={180} rx={110} ry={26} fill="#1B1B1B" stroke="var(--quiet)" strokeWidth={1.6} />
        <ellipse cx={165} cy={180} rx={98} ry={20} fill="none" stroke="#2A2A2A" strokeWidth={6} />
        <ellipse cx={165} cy={180} rx={11} ry={3.6} fill="#000" stroke="var(--input)" />
        <rect x={61} y={237} width={208} height={50} rx={8} fill="#000" stroke="var(--input)" strokeWidth={1.2} />
        {[0, 1, 2, 3, 4].map((i) => (
          <rect key={i} x={67 + i * 31} y={242} width={28} height={40} rx={4} fill="#161616" stroke="var(--input)" />
        ))}
        <rect x={226.5} y={239} width={38} height={46} rx={6} fill="#7A2226" />
        <rect x={231.5} y={242} width={28} height={40} rx={4} fill="#161616" />
      </svg>
      {/* The words of the drawing grow with it, and so do their bars. */}
      <span className="absolute top-[15.6%] left-[9.1%] -translate-y-1/2 text-[4.24cqw] leading-tight"><Slot w={22} unit="cqw" className="block" /></span>
      <span className="absolute top-[15.8%] right-[9.1%] -translate-y-1/2 text-[3.33cqw] leading-tight"><Slot w={32} unit="cqw" className="block" /></span>
      <span className="absolute top-[97%] left-1/2 -translate-1/2 text-[3.64cqw] leading-tight"><Slot w={22} unit="cqw" className="block" /></span>
    </div>
  );
}
