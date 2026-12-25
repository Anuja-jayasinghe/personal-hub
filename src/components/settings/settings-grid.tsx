import { PageHeader } from "@/components/shell/page-header";

/**
 * Settings (board Sm, C315): on a computer the title and the list of sections stay and the chosen one opens
 * beside the list; on a phone the list is its own page and each section another.
 */
export function SettingsGrid({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4">
      <div className="hidden md:block">
        <PageHeader title="Settings" />
      </div>
      <div className="flex flex-col gap-6 md:grid md:grid-cols-[17.5rem_minmax(0,1fr)] md:items-start">
        <nav aria-label="Settings" className="hidden md:sticky md:top-7 md:block">
          {menu}
        </nav>
        <div className="flex min-w-0 flex-col gap-6">{children}</div>
      </div>
    </div>
  );
}
