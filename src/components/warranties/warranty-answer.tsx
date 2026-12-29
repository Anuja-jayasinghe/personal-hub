import { warrantyAnswer, warrantyState } from "@/features/warranties/logic";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

/** "Under warranty" or not, with a dot and the date (C281). The same words on the page and in the form. */
export function Answer({ endsOn, today }: { endsOn: string | null; today: string }) {
  const { state } = warrantyState(null, endsOn, today);
  const { head, sub } = warrantyAnswer(endsOn, today, formatDate);
  return (
    <div className="flex items-center gap-3">
      <span aria-hidden className={cn("size-3 shrink-0 rounded-full", state === "soon" ? "bg-status-soon shadow-[0_0_0.875rem_var(--status-soon)]" : state === "live" ? "bg-covered shadow-[0_0_0.875rem_var(--covered)]" : "bg-muted-foreground")} />
      <span>
        <span className="block text-[1.375rem] leading-tight font-semibold md:text-[1.75rem]">{head}</span>
        <span className={cn("mt-1 block font-mono text-[0.8125rem]", state === "soon" ? "text-status-soon" : "text-muted-foreground")}>{sub}</span>
      </span>
    </div>
  );
}
