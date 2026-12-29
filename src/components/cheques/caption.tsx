import type { Tone } from "@/features/cheques/logic";
import { cn } from "@/lib/utils";

const TONE: Record<Tone, string> = {
  plain: "text-muted-foreground",
  go: "text-covered",
  warn: "text-status-soon",
  bank: "text-bank",
  bad: "text-status-overdue",
  dim: "text-muted-foreground before:opacity-45",
};

/** The short small spaced-capitals status line with its dot (C297). */
export function ChequeCaption({ text, tone, className }: { text: string; tone: Tone; className?: string }) {
  return (
    <span className={cn("flex items-center gap-[0.4375rem] font-mono text-[0.65625rem] font-medium tracking-[0.09em] uppercase before:size-1.5 before:shrink-0 before:rounded-full before:bg-current", TONE[tone], className)}>
      {text}
    </span>
  );
}
