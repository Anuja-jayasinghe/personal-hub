import { LARGE_SCREEN_ZOOM } from "@/components/shared/large-screen";
import { PageHeader } from "@/components/shell/page-header";
import { cn } from "@/lib/utils";

/**
 * Settings (board Sm, C315, C462): on a computer the title and the list of sections stay and the chosen one opens
 * beside the list, growing with a large screen as the other pages do (C426); on a phone the list is its own page
 * and each section another.
 */
export function SettingsGrid({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="hidden md:block">
        <PageHeader title="Settings" />
      </div>
      <div className={cn("flex flex-col gap-6 md:grid md:grid-cols-[16.5rem_minmax(0,1fr)] md:items-start", LARGE_SCREEN_ZOOM)}>
        <nav aria-label="Settings" className="hidden md:sticky md:top-7 md:block">
          {menu}
        </nav>
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
      </div>
    </div>
  );
}
