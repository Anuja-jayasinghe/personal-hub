import Link from "next/link";
import { LivingLogo } from "@/components/brand/living-logo";
import { getIcon } from "@/components/shell/icons";
import { isCurrent, type NavItem } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

/**
 * The links of the phone bar and the desktop rail: icons only (C205), Home being the mark itself. Pure
 * markup: the current page comes in as `pathname`, so the same links render as a fallback (nothing
 * current) while the real path is read on the client.
 */
export function NavLinks({ items, pathname, variant }: { items: NavItem[]; pathname: string | null; variant: "bar" | "rail" }) {
  return items.map((item) => {
    const Icon = getIcon(item.icon);
    const current = pathname !== null && isCurrent(item, pathname);
    // At Home the living mark alone says so (C399): no tile, no hover tile, and on the rail no focus ring, where the
    // name tag still answers the keyboard. With reduced motion the mark is still, so there the tile stays.
    const markOnly = current && item.key === "home";
    return (
      <Link
        key={item.key}
        href={item.href}
        aria-label={item.label}
        aria-current={current ? "page" : undefined}
        title={variant === "bar" ? item.label : undefined}
        className={cn(
          "group relative flex size-[52px] shrink-0 items-center justify-center text-foreground outline-none transition-colors",
          !(markOnly && variant === "rail") && "focus-visible:ring-2 focus-visible:ring-ring",
          variant === "rail" ? "rounded-2xl" : "h-12 rounded-full",
          markOnly ? "motion-reduce:bg-foreground/12" : current ? "bg-foreground/12" : "hover:bg-foreground/6",
        )}
      >
        {item.key === "home" ? <LivingLogo size={variant === "rail" ? 34 : 26} atHome={pathname === "/"} /> : <Icon aria-hidden className="size-6 shrink-0" />}
        {variant === "rail" ? (
          <span className="pointer-events-none absolute left-[calc(100%+0.9rem)] z-50 translate-x-1 rounded-md border bg-popover px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-popover-foreground opacity-0 shadow-md transition-[opacity,transform] group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100">
            {item.label}
          </span>
        ) : null}
      </Link>
    );
  });
}
