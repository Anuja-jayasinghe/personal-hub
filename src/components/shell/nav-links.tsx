import Link from "next/link";
import { LivingLogo } from "@/components/brand/living-logo";
import { getIcon } from "@/components/shell/icons";
import { isCurrent, type NavItem } from "@/components/shell/nav";
import { NavGlass } from "@/components/shell/nav-glass";
import { cn } from "@/lib/utils";

/** Settings stands at the bottom of the rail, apart from the sections (C469). */
const atFoot = (item: NavItem, variant: "bar" | "rail") => variant === "rail" && item.key === "settings";

/**
 * The links of the phone bar and the desktop rail: icons only (C205), Home being the mark itself. Pure
 * markup: the current page comes in as `pathname`, so the same links render as a fallback (nothing
 * current) while the real path is read on the client. `toward` is the section just clicked, lit while its page
 * is on the way; `aria-current` stays with the page that is really open.
 */
export function NavLinks({ items, pathname, variant, toward, onGo }: { items: NavItem[]; pathname: string | null; variant: "bar" | "rail"; toward?: string; onGo?: (key: string) => void }) {
  const at = pathname === null ? -1 : items.findIndex((item) => (toward ? item.key === toward : isCurrent(item, pathname)));
  const quiet = items[at]?.key === "home";
  const links = items.map((item, i) => {
    const Icon = getIcon(item.icon);
    const current = pathname !== null && isCurrent(item, pathname);
    // At Home the living mark alone says so (C399): no hover tile, and on the rail no focus ring, where the name tag
    // still answers the keyboard.
    const lit = i === at;
    const markOnly = lit && item.key === "home";
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-label={item.label}
        aria-current={current ? "page" : undefined}
        onClick={onGo ? (e) => { if (!(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) onGo(item.key); } : undefined}
        title={variant === "bar" ? item.label : undefined}
        className={cn(
          "group relative flex size-[3.25rem] shrink-0 items-center justify-center text-foreground outline-none transition-colors",
          !(markOnly && variant === "rail") && "focus-visible:ring-2 focus-visible:ring-ring",
          variant === "rail" ? "rounded-2xl" : "h-12 rounded-full",
          atFoot(item, variant) && "mt-auto",
          !lit && "hover:bg-foreground/6",
        )}
      >
        {item.key === "home" ? <LivingLogo size={variant === "rail" ? 34 : 26} atHome={toward ? lit : pathname === "/"} /> : <Icon aria-hidden className="size-6 shrink-0" />}
        {variant === "rail" ? (
          <span className="pointer-events-none absolute left-[calc(100%+0.9rem)] z-50 translate-x-1 rounded-md border bg-popover px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-popover-foreground opacity-0 shadow-md transition-[opacity,transform] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
            {item.label}
          </span>
        ) : null}
      </Link>
    );
  });
  return (
    <>
      {/* Always first, so it is one piece that lives on; after a page with no icon here it appears in place. */}
      {at >= 0 ? <NavGlass index={at} variant={variant} quiet={quiet} foot={atFoot(items[at], variant)} /> : null}
      {links}
    </>
  );
}
