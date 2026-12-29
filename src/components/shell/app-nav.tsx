"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/components/shell/nav";
import { NavLinks } from "@/components/shell/nav-links";

/**
 * NavLinks with the current page read from the URL. usePathname() is request-time data on pages with
 * a changing id (/vehicles/[id]), so callers wrap this in Suspense with a plain NavLinks as fallback.
 * The section just clicked is lit at once, without waiting for its page (C402); the address decides again
 * as soon as it changes.
 */
export function CurrentNavLinks({ items, variant }: { items: NavItem[]; variant: "bar" | "rail" }) {
  const pathname = usePathname();
  const [going, setGoing] = useState<{ from: string; key: string } | null>(null);
  if (going && going.from !== pathname) setGoing(null);
  const toward = going?.from === pathname ? going.key : undefined;
  return <NavLinks items={items} pathname={pathname} variant={variant} toward={toward} onGo={(key) => setGoing({ from: pathname, key })} />;
}
