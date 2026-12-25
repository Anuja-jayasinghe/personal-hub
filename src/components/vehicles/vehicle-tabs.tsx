import Link from "next/link";
import { Slot } from "@/components/shared/slot";

/** Overview / Documents, on the page and its loading screen (C444). Not drawn for a person who may not see Documents. */
export function VehicleTabs({ tabs }: { tabs: readonly { key: string; label: string; href: string; on: boolean }[] }) {
  if (tabs.length < 2) return null;
  return (
    <Slot known i={2} w={16} inset="0px" round="0.9375rem" className="block w-full md:w-fit">
      <nav aria-label="Vehicle sections" className="grid w-full grid-cols-2 gap-1 rounded-[0.9375rem] border bg-[#0e0e10] p-1 md:min-w-64">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={t.on ? "page" : undefined}
            className={`flex min-h-11 items-center justify-center rounded-[0.6875rem] px-5 text-sm font-semibold transition-colors ${t.on ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"}`}
          >
            {t.label}
          </Link>
        ))}
      </nav>
    </Slot>
  );
}
