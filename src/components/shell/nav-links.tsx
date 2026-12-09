import Link from "next/link";
import { getIcon } from "@/components/shell/icons";
import { isCurrent, type NavItem } from "@/components/shell/nav";
import { cn } from "@/lib/utils";

/**
 * The links of the phone bar and the desktop rail (DESIGN.md, Navigation). Pure markup: the current
 * page comes in as `pathname`, so the same links render as a fallback (nothing current) while the
 * real path is read on the client.
 */
export function NavLinks({ items, pathname, variant }: { items: NavItem[]; pathname: string | null; variant: "bar" | "rail" }) {
  return items.map((item) => {
    const Icon = getIcon(item.icon);
    const current = pathname !== null && isCurrent(item, pathname);

    // Desktop navigation keeps the section name visible; icon-only navigation hid too much of the hub.
    if (variant === "rail") {
      return (
        <Link
          key={item.key}
          href={item.href}
          aria-current={current ? "page" : undefined}
          className={cn(
            "group flex min-h-10 w-full items-center gap-3 rounded-md px-3 text-left text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring",
            current ? "bg-accent font-semibold text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
          )}
        >
          <Icon aria-hidden className="size-[18px] shrink-0" />
          <span className="truncate">{item.label}</span>
        </Link>
      );
    }

    return (
      <Link
        key={item.key}
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={cn(
          "group flex min-h-11 flex-col items-center justify-center gap-1 rounded-xl py-1 text-[10.5px] leading-none outline-none focus-visible:ring-2 focus-visible:ring-ring",
          current ? "font-semibold text-foreground" : "font-medium text-label hover:text-foreground",
        )}
      >
        <span className={cn("flex h-8 w-[52px] items-center justify-center rounded-xl", current && "bg-accent text-primary ring-1 ring-primary/45")}>
          <Icon className="size-[22px]" />
        </span>
        {item.label}
      </Link>
    );
  });
}
