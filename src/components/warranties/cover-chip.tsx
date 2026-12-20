import { coverState, coverText, type CoverState } from "@/features/warranties/logic";
import { formatDate } from "@/lib/format";

const TONE: Record<CoverState, string> = {
  active: "bg-status-ok-soft text-status-ok",
  ending: "bg-status-soon-soft text-status-soon",
  ended: "bg-raised text-muted-foreground",
  unknown: "bg-raised text-muted-foreground",
};

/** When a cover ends, in words; the colour only repeats what the words already say. */
export function CoverChip({ endsOn, today }: { endsOn: string | null; today: string }) {
  return <span className={`w-fit rounded-full px-2.5 py-1 text-xs font-medium ${TONE[coverState(endsOn, today)]}`}>{coverText(endsOn, today, formatDate)}</span>;
}
