import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getIcon } from "@/components/shell/icons";
import { morePageItems } from "@/components/shell/nav";
import { PageHeader } from "@/components/shell/page-header";
import { navItemVisible } from "@/features/people/access";
import { getAccess, getAuthState } from "@/lib/auth";

export const metadata: Metadata = { title: "More" };

/**
 * The phone's fifth tab (board Sm, C316): the parts that do not fit in the bar, Notifications and
 * Settings (for anyone let in: a shared person finds their Home choice there, C200). Your account and Sign out are in the profile bubble at the top right.
 */
export default async function MorePage() {
  // Only the parts this person may see (S.8, C114).
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const signedIn = (await getAuthState()).status === "ok";
  const items = morePageItems().filter((i) => (i.key === "settings" ? signedIn : navItemVisible(access, i.key)));
  const links = [
    ...items.filter((i) => i.key !== "settings"),
    ...(signedIn ? [{ key: "notifications", label: "Notifications", href: "/notifications", icon: "bell" }] : []),
    ...items.filter((i) => i.key === "settings"),
  ];

  return (
    <>
      <PageHeader title="More" />

      <nav aria-label="More sections">
        <ul className="divide-y overflow-hidden rounded-[1.25rem] border bg-card">
          {links.map((p) => {
            const Icon = getIcon(p.icon);
            return (
              <li key={p.key}>
                <Link href={p.href} className="flex min-h-[3.625rem] items-center gap-3.5 px-4 outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                  <Icon className="size-5" aria-hidden />
                  <span className="flex-1 text-[0.9375rem] font-medium">{p.label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </>
  );
}
