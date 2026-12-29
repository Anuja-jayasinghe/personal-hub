import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Arrival } from "@/components/shared/arrival";
import { KeepShown } from "@/components/shared/last-shown";
import { Slot, soft } from "@/components/shared/slot";
import { getIcon } from "@/components/shell/icons";
import { MORE_LIST, MORE_ROW } from "@/components/shell/more-shape";
import { morePageItems } from "@/components/shell/nav";
import { PageHeader } from "@/components/shell/page-header";
import { navItemVisible } from "@/features/people/access";
import { getAccess, getAuthState } from "@/lib/auth";

export const metadata: Metadata = { title: "More" };

/**
 * The phone's fifth tab (board Sm, C316): the parts that do not fit in the bar, and
 * Settings (for anyone let in: a shared person finds their Home choice there, C200). Your account and Sign out are in the profile bubble at the top right.
 */
export default async function MorePage() {
  // Only the parts this person may see (S.8, C114).
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const signedIn = (await getAuthState()).status === "ok";
  const items = morePageItems().filter((i) => (i.key === "settings" ? signedIn : navItemVisible(access, i.key)));

  return (
    <>
      <PageHeader title="More" />

      <KeepShown list="more" count={items.length} />
      <Arrival>
        <nav aria-label="More sections">
          <ul className={MORE_LIST}>
            {items.map((p, i) => {
              const Icon = getIcon(p.icon);
              return (
                <li key={p.key}>
                  <Link href={p.href} className={`${MORE_ROW} outline-none hover:bg-raised focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset`}>
                    <Icon className={`size-5 ${soft}`} aria-hidden />
                    <span className="flex-1 text-[0.9375rem] font-medium"><Slot w={5} i={i}>{p.label}</Slot></span>
                    <ChevronRight className={`size-4 text-muted-foreground ${soft}`} aria-hidden />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </Arrival>
    </>
  );
}
