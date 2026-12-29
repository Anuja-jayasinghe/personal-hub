import Link from "next/link";
import { OpenBell } from "@/components/notifications/bell";
import { getIcon } from "@/components/shell/icons";
import { dueWords, lineDots, phoneRows, shortDay, WINDOW_DAYS, type UpArea, type UpRow, type UpTone } from "@/features/home/home";

const ICON: Record<UpArea, string> = { bills: "receipt", vehicles: "car", cheques: "cheque", warranties: "shield", electricity: "zap" };
const INK: Record<UpTone, string> = { late: "var(--destructive)", soon: "var(--status-soon)", later: "var(--foreground)" };
const TEXT: Record<UpTone, string> = { late: "text-destructive", soon: "text-status-soon", later: "text-muted-foreground" };
const x = (day: number) => Math.round((8 + (day / WINDOW_DAYS) * 310) * 10) / 10;

/** The next 30 days as one line: it draws out from today and each day's dot lands in turn (C392). */
function Line({ rows, today }: { rows: readonly UpRow[]; today: string }) {
  const dots = lineDots(rows, today);
  const summary = rows.map((r) => `${r.label}, ${dueWords(r.daysUntil)}`).join("; ");
  return (
    <svg viewBox="0 0 326 66" role="img" aria-label={`The next ${WINDOW_DAYS} days: ${summary}.`} className="mt-3 w-full overflow-visible font-mono">
      <path d="M8 40H318" pathLength={1} stroke="var(--input)" strokeWidth={2} className="home-draw" />
      {Array.from({ length: WINDOW_DAYS + 1 }, (_, d) => (
        <path key={d} d={`M${x(d)} 37v6`} stroke="var(--input)" />
      ))}
      {dots.map((d) => (
        <g key={d.day} className="home-dot" style={{ animationDelay: `${200 + d.day * 14}ms` }}>
          {d.tone === "later" ? null : <circle cx={x(d.day)} cy={40} r={7} fill={INK[d.tone]} className="home-pulse" />}
          <circle cx={x(d.day)} cy={40} r={7} fill={INK[d.tone]} />
          {d.text ? (
            <text x={x(d.day)} y={22} textAnchor="middle" fontSize={12} fill={INK[d.tone]}>
              {d.text}
            </text>
          ) : null}
        </g>
      ))}
      <text x={8} y={62} fontSize={10} className="fill-muted-foreground">
        today
      </text>
      <text x={318} y={62} fontSize={10} textAnchor="end" className="fill-muted-foreground">
        {WINDOW_DAYS} days
      </text>
    </svg>
  );
}

/** "Next up" (board H, with dates 3 of the dates board): the line, then every date as a row that opens its page. */
export function NextUp({ rows, today, canSeeAll }: { rows: readonly UpRow[]; today: string; /** The person has Reminders, so the bell lists the rest of the rows. */ canSeeAll: boolean }) {
  // On a phone a long list would push the tiles off the first screen, so the rest waits under the bell.
  const first = canSeeAll ? phoneRows(rows) : rows.length;
  return (
    <section aria-labelledby="next-up" className="rounded-2xl border bg-card px-4 py-3.5">
      <h2 id="next-up" className="text-sm font-semibold">
        Next up
      </h2>
      {rows.length === 0 ? (
        <p className="mt-2 text-sm text-muted-foreground">Nothing due in the next {WINDOW_DAYS} days.</p>
      ) : (
        <>
          <Line rows={rows} today={today} />
          <ul className="mt-1.5">
            {rows.map((r, i) => {
              const Icon = getIcon(ICON[r.area]);
              return (
                <li key={r.key} className={`home-rise border-t ${i >= first ? "max-md:hidden" : ""}`} style={{ animationDelay: `${Math.min(i, 8) * 45}ms` }}>
                  <Link href={r.href} className="flex min-h-11 items-center gap-3 rounded-md py-1 outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring">
                    <Icon className={`size-[1.125rem] shrink-0 ${TEXT[r.tone]}`} />
                    <span className="min-w-0 flex-1 text-[0.8125rem]">{r.label}</span>
                    <span className={`shrink-0 font-mono text-xs ${TEXT[r.tone]}`}>{r.area === "cheques" && r.daysUntil > 0 ? shortDay(r.date) : dueWords(r.daysUntil)}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {rows.length > first ? (
            <OpenBell className="flex min-h-11 w-full items-center justify-between rounded-md border-t text-[0.8125rem] text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring md:hidden">
              All reminders
              <span aria-hidden className="font-mono text-xs">{rows.length - first} more ›</span>
            </OpenBell>
          ) : null}
        </>
      )}
    </section>
  );
}
