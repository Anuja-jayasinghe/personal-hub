import { CheckCircle2, Clock3, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import type { HomeBrief } from "@/features/home/home";

const tone = {
  overdue: { Icon: TriangleAlert, text: "text-status-overdue" },
  soon: { Icon: Clock3, text: "text-status-soon" },
  ok: { Icon: CheckCircle2, text: "text-status-ok" },
} as const;

/** A plain daily summary; urgent records live in the adjacent action list. */
export function HomeHero({ greeting, brief, children }: { greeting: string; brief: HomeBrief; children?: ReactNode }) {
  const current = tone[brief.tone];
  return (
    <section aria-label="Today" className={`grid gap-4 border-b border-border pb-5 md:gap-6 md:pb-6 ${children ? "lg:grid-cols-[minmax(0,1fr)_minmax(18rem,0.85fr)] lg:items-center" : ""}`}>
      <div className="flex min-w-0 flex-col gap-3">
        <h1 className="text-2xl font-semibold leading-tight tracking-tight text-balance md:text-4xl">{greeting}</h1>
        <div className="flex flex-col gap-2">
          <p className={`flex items-center gap-2 text-base font-medium ${current.text}`}>
            <current.Icon aria-hidden className="size-[18px] shrink-0" />
            {brief.headline}
          </p>
          {brief.chips.length > 0 ? (
            <ul className="flex flex-wrap gap-2">
              {brief.chips.map((chip) => (
                <li key={chip.text} className="rounded-md border border-border bg-muted px-2.5 py-1 text-xs text-muted-foreground">
                  {chip.text}
                </li>
              ))}
            </ul>
          ) : null}
          {brief.nextUp ? <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{brief.nextUp}</p> : null}
        </div>
      </div>
      {children ? <div className="min-w-0">{children}</div> : null}
    </section>
  );
}
