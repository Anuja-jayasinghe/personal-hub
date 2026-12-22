/**
 * Settings (board Sm, C315): on a computer the list of sections stays on the left and the chosen one
 * opens beside it; on a phone the list is its own page and each section another.
 */
export function SettingsGrid({ menu, children }: { menu: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-6 md:grid md:grid-cols-[280px_minmax(0,1fr)] md:items-start">
      <nav aria-label="Settings" className="hidden md:sticky md:top-7 md:block md:pt-14">
        {menu}
      </nav>
      <div className="flex min-w-0 flex-col gap-6">{children}</div>
    </div>
  );
}
