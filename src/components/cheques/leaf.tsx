import { useId } from "react";
import type { Ink, Look } from "@/features/cheques/logic";
import { formatMoney } from "@/lib/format";
import { cn } from "@/lib/utils";

/** A received cheque drawn as a leaf of paper (C294). Its colours are the paper's own, not the theme's. */
export type LeafCheque = { kind: "regular" | "blank"; fromParty: string | null; bank: string | null; amount: string | null; chequeDate: string | null; note: string | null };

const INK: Record<Ink, string> = { blank: "#4A6A9A", bank: "#2B5FD9", bad: "#C62F3A", done: "#1F8A4C", grey: "#7C7F86", warn: "#D9741B" };
const MONO = "var(--font-mono), ui-monospace, monospace";

/** Long names are cut so they stay on the paper. */
const fit = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const SIGN = "M326 158c8-20 14-8 18 0s10-20 16-10 8 12 14 4 12-8 20 0c-10 2-22 6-34 8";
const SIGN_BLANK = "M330 158c10-18 16-6 22-2s8-18 18-10 10 12 22 4";

export function ChequeLeaf({
  cheque,
  look,
  seed = 0,
  stamp,
  sign,
  ink,
  className,
}: {
  cheque: LeafCheque;
  /** Where it stands: the stamp and the coloured rim. Left out while a cheque is being typed. */
  look?: Look;
  seed?: number;
  /** The stamp lands now; "late" waits for the thrown-back paper (bounced). */
  stamp?: "fresh" | "late";
  /** The signature writes itself (just saved). */
  sign?: boolean;
  /** The date and amount ink in (a blank cheque just written). */
  ink?: boolean;
  className?: string;
}) {
  const id = useId().replace(/[^A-Za-z0-9_-]/g, "");
  const blank = cheque.kind === "blank";
  const digits = cheque.chequeDate ? cheque.chequeDate.split("-").reverse().join("") : "";
  const amount = cheque.amount && Number.isFinite(Number(cheque.amount)) ? Number(cheque.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "";
  const inked = (delay: number) => (ink ? { className: "motion-safe:animate-[cheque-ink_0.35s_ease-out_both]", style: { animationDelay: `${delay}s` } } : {});
  const text = (x: number, y: number, size: number, weight: number, fill: string, value: string, more: React.SVGProps<SVGTextElement> = {}) =>
    value ? (
      <text x={x} y={y} fontFamily={MONO} fontSize={size} fontWeight={weight} fill={fill} {...more}>
        {value}
      </text>
    ) : null;
  const dash = (x1: number, x2: number, y: number) => <path d={`M${x1} ${y}H${x2}`} stroke="#8D8B80" strokeWidth="1" strokeDasharray="1.5 2.5" />;
  const rim = look?.section === "review" ? INK.warn : look?.ready ? "#4FBF6A" : "transparent";
  const mark = look?.stamp;
  const delay = stamp === "late" ? "0.32s" : undefined;
  const label = `Cheque${cheque.fromParty ? ` from ${cheque.fromParty}` : ""}${amount ? `, ${formatMoney(Number(cheque.amount))}` : ""}`;

  return (
    <svg
      viewBox="0 0 440 190"
      role="img"
      aria-label={label}
      className={cn("block h-auto w-full overflow-visible", mark && stamp && "origin-[50%_60%] motion-safe:animate-[cheque-jolt_0.55s_ease-out_both]", className)}
      style={{ animationDelay: delay }}
    >
      <defs>
        <filter id={`${id}r`} x="-5%" y="-10%" width="110%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed={(seed % 7) + 1} result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.2" />
        </filter>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#EEEBDF" />
          <stop offset=".6" stopColor="#E2E0D3" />
          <stop offset="1" stopColor="#D3D2C5" />
        </linearGradient>
        <pattern id={`${id}p`} width="44" height="14" patternUnits="userSpaceOnUse">
          <path d="M0 7Q11 0 22 7T44 7" fill="none" stroke="#4E8F8A" strokeOpacity=".20" strokeWidth="1" />
          <path d="M0 11Q11 4 22 11T44 11" fill="none" stroke="#4E8F8A" strokeOpacity=".12" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="440" height="190" rx="9" fill={`url(#${id}g)`} stroke={rim} strokeWidth="3" />
      <rect width="440" height="190" rx="9" fill={`url(#${id}p)`} />
      <rect width="440" height="190" rx="9" fill="none" stroke="rgba(0,0,0,.35)" strokeWidth="1" />
      {text(16, 24, 12, 700, "#24313A", fit((cheque.bank || "Bank").toUpperCase(), 30))}
      {text(16, 38, 7.5, 500, "#6A6D66", "PAY AT ANY BRANCH")}
      {text(16, 86, 9, 500, "#6A6D66", blank ? "SIGNED, AMOUNT AND DATE BLANK" : "FROM")}
      {blank ? text(16, 106, 13, 500, "#8D8B80", fit(cheque.fromParty || "—", 32)) : text(16, 106, 15, 600, "#1B1D22", fit(cheque.fromParty ?? "", 28))}
      {dash(16, 270, 112)}
      <rect x="296" y="82" width="132" height="34" rx="3" fill="rgba(255,255,255,.55)" stroke="#8D8B80" strokeWidth=".8" />
      {text(304, 104, 10, 500, "#6A6D66", "Rs.")}
      <g {...inked(0.9)}>{text(421, 105, 15.5, 700, "#1B1D22", amount, { textAnchor: "end", ...(amount.length > 11 ? { textLength: 100, lengthAdjust: "spacingAndGlyphs" } : {}) })}</g>
      {Array.from({ length: 8 }, (_, i) => {
        const x = 262 + i * 15 + (i > 1 ? 5 : 0) + (i > 3 ? 5 : 0);
        return (
          <g key={i}>
            <rect x={x} y="14" width="13" height="19" rx="2" fill="rgba(255,255,255,.55)" stroke="#8D8B80" strokeWidth=".8" />
            {digits[i] ? (
              <g {...inked(0.15 + i * 0.09)}>{text(x + 6.5, 28.5, 12.5, 600, "#1B1D22", digits[i], { textAnchor: "middle" })}</g>
            ) : null}
          </g>
        );
      })}
      {text(262, 10, 7, 500, "#6A6D66", "D  D    M  M    Y  Y  Y  Y", { xmlSpace: "preserve" })}
      {cheque.note ? text(16, 150, 10, 500, "#6A6D66", fit(`FOR  ${cheque.note.replace(/\s+/g, " ")}`, 38), { xmlSpace: "preserve" }) : null}
      {dash(16, 250, 158)}
      <path
        d={blank ? SIGN_BLANK : SIGN}
        pathLength={1}
        fill="none"
        stroke="#25324F"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={sign ? "[stroke-dasharray:1] motion-safe:animate-[cheque-sign_1.1s_ease-in-out_0.25s_both]" : undefined}
      />
      {text(398, 178, 7.5, 500, "#6A6D66", "AUTHORISED SIGNATURE", { textAnchor: "end" })}
      {mark ? (
        <g
          key={mark.word}
          className={cn("[transform-box:fill-box] [transform-origin:center] [transform:rotate(-9deg)]", stamp && "motion-safe:animate-[cheque-thump_0.55s_cubic-bezier(.2,1.5,.4,1)_both]")}
          style={{ animationDelay: delay }}
        >
          <g filter={`url(#${id}r)`} opacity=".9">
            <rect x="38" y="118" width="206" height="50" rx="7" fill="none" stroke={INK[mark.ink]} strokeWidth="3.4" />
            <rect x="43" y="123" width="196" height="40" rx="4" fill="none" stroke={INK[mark.ink]} strokeWidth="1.2" />
            {text(141, 152, mark.word.length > 8 ? 19 : 25, 700, INK[mark.ink], mark.word, { textAnchor: "middle", letterSpacing: 2 })}
          </g>
        </g>
      ) : null}
    </svg>
  );
}
