import { ArrowRight, CarFront, CheckSquare2, FileCheck2, ReceiptText, ShieldCheck } from "lucide-react";
import Link from "next/link";
import type { AreaGlance } from "@/features/home/home";

const areaMeta = {
  vehicles: { label: "Vehicles", href: "/vehicles", Icon: CarFront, noun: "vehicle" },
  cheques: { label: "Cheques", href: "/cheques", Icon: FileCheck2, noun: "cheque" },
  warranties: { label: "Warranties", href: "/warranties", Icon: ShieldCheck, noun: "warranty" },
  bills: { label: "Bills", href: "/bills", Icon: ReceiptText, noun: "bill" },
  tasks: { label: "Tasks & notes", href: "/tasks", Icon: CheckSquare2, noun: "task" },
} as const;

/** Compact section rollups. Item details stay in Needs attention or inside their owning section. */
export function AreaGlances({ areas, className = "" }: { areas: readonly AreaGlance[]; windowDays: number; className?: string }) {
  if (areas.length === 0) return null;
  return (
    <div className={`divide-y divide-border ${className}`}>
      {areas.map((area) => {
        const meta = areaMeta[area.area];
        const overdue = area.overdue > 0;
        const summary = overdue
          ? `${area.overdue} overdue`
          : area.due > 0
            ? `${area.due} coming up`
            : `Nothing due soon`;
        const extra = area.area === "vehicles" && area.records > 1 ? ` · ${area.records} vehicles` : "";
        return (
          <Link key={area.area} href={meta.href} className="group flex min-h-14 items-center gap-3 py-2 outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <meta.Icon aria-hidden className={`size-[18px] shrink-0 ${overdue ? "text-status-overdue" : "text-muted-foreground"}`} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{meta.label}</span>
              <span className={`block text-xs ${overdue ? "text-status-overdue" : "text-muted-foreground"}`}>{summary}{extra}</span>
            </span>
            <ArrowRight aria-hidden className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </Link>
        );
      })}
    </div>
  );
}
