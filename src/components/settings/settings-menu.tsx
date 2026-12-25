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

const ROW = 3.375;

export function SettingsMenuLinks({ pathname, summaries }: { pathname: string | null; summaries?: SettingsSummaries }) {
  // `/settings` shows the first section on a computer, so that row is marked there, and only there.
  const at = pathname === "/settings" ? 0 : SETTINGS_PAGES.findIndex((p) => p.href === pathname);
  return (
    <ul className="relative overflow-hidden rounded-[1.25rem] border bg-card max-md:divide-y md:p-1.5">
      {/* The chosen one is the menu's clear glass (C401), sliding from row to row. */}
      {at >= 0 ? (
        <li
          role="presentation"
          className="pointer-events-none absolute inset-x-1.5 top-1.5 rounded-[0.875rem] bg-linear-135 from-white/8 to-white/3 shadow-[inset_1px_1px_0_rgb(255_255_255/0.45),inset_-1px_-1px_0_rgb(255_255_255/0.22),inset_0_0_0.5625rem_rgb(255_255_255/0.07)] transition-[translate] duration-[420ms] ease-[cubic-bezier(.16,1,.3,1)] motion-reduce:transition-none max-md:hidden"
          style={{ height: `${ROW}rem`, translate: `0 ${at * ROW}rem` }}
        />
      ) : null}
      {SETTINGS_PAGES.map((p) => {
        const current = pathname === p.href;
        return (
          <li key={p.href}>
            <Link
              href={p.href}
              aria-current={current ? "page" : undefined}
              className="relative flex min-h-[3.625rem] items-center gap-3.5 px-4 py-2 outline-none max-md:active:bg-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset md:h-[3.375rem] md:min-h-0 md:rounded-[0.875rem] md:px-3.5 md:hover:bg-white/3"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[0.9375rem] font-medium">{p.label}</span>
                <span className="min-h-4 truncate font-mono text-[0.6875rem] text-muted-foreground">{summaries?.[p.key]}</span>
              </span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
