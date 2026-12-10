import { navItemVisible } from "@/features/people/access";
import { getAccess, getAuthState } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronRight } from "lucide-react";
import { AccountCard } from "@/components/shell/account-card";
import { getIcon } from "@/components/shell/icons";
import { morePageItems } from "@/components/shell/nav";
import { PageHeader } from "@/components/shell/page-header";
import { SignOutRow } from "@/components/shell/sign-out-row";

export const metadata: Metadata = { title: "More" };

/**
 * The phone's fifth tab (DESIGN.md, Navigation; board HMore): your account, the parts that do not fit
 * in the bar, Settings and sign out. Only pages that exist today are listed.
 */
export default async function MorePage() {
  // Only the parts this person may see (S.8, C114).
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const state = await getAuthState();
  const signedIn = state.status === "ok";
  const items = morePageItems().filter((i) => navItemVisible(access, i.key));
  const parts = items.filter((i) => i.key !== "settings");
  const settings = items.find((i) => i.key === "settings");
  const links = [
    ...parts,
    ...(signedIn ? [{ key: "notifications", label: "Notifications", href: "/notifications", icon: "bell" }] : []),
    ...(settings ? [settings] : []),
  ];

  return (
    <>
      <PageHeader title="More" />

      <Suspense fallback={<div aria-hidden className="min-h-20 rounded-xl border bg-card" />}>
        <AccountCard />
      </Suspense>

      <nav aria-label="More sections">
        <ul className="divide-y divide-raised rounded-xl border bg-card px-4">
          {links.map((p) => {
          const Icon = getIcon(p.icon);
          return (
            <li key={p.key}>
              <Link href={p.href} className="flex min-h-14 items-center gap-3 rounded-md outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring">
                <Icon className="size-[18px] text-primary" aria-hidden />
                <span className="flex-1 text-[15px] font-medium">{p.label}</span>
                <ChevronRight className="size-4 text-quiet" aria-hidden />
              </Link>
            </li>
          );
          })}
        </ul>
      </nav>

      {state.status !== "signed-out" && state.status !== "not-configured" ? <SignOutRow /> : null}
    </>
  );
}
