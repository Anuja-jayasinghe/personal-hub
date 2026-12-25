"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SETTINGS_PAGES, type SettingsSummaries } from "./settings-ui";

/**
 * The list of Settings sections, each with what it holds now (board Sm, C315). Beside the section on a
 * computer, where `/settings` itself shows the first section; the whole of `/settings` on a phone.
 */
export function SettingsMenu({ summaries }: { summaries?: SettingsSummaries }) {
  const pathname = usePathname();
  return <SettingsMenuLinks pathname={pathname} summaries={summaries} />;
}

export function SettingsMenuLinks({ pathname, summaries }: { pathname: string | null; summaries?: SettingsSummaries }) {
  return (
    <ul className="divide-y overflow-hidden rounded-[1.25rem] border bg-card">
      {SETTINGS_PAGES.map((p) => {
        const current = pathname === p.href;
        // `/settings` shows the first section on a computer, so that row is marked there, and only there.
        const shown = pathname === "/settings" && p.key === SETTINGS_PAGES[0].key;
        return (
          <li key={p.href}>
            <Link
              href={p.href}
              aria-current={current ? "page" : undefined}
              className={`flex min-h-[3.625rem] items-center gap-3.5 px-4 py-2 outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset ${current ? "bg-raised" : shown ? "md:bg-raised" : ""}`}
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[0.9375rem] font-medium">{p.label}</span>
                <span className="min-h-4 font-mono text-[0.6875rem] text-muted-foreground">{summaries?.[p.key]}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
