import { PageHeader } from "@/components/shell/page-header";

/**
 * A section's own title row, on a phone only: on a computer the "Settings" title above the list stays, and
 * the section says its name itself (boards Sm).
 */
export function SettingsPageHeader({ title }: { title: string }) {
  return (
    <div className="md:hidden">
      <PageHeader title={title} back={{ href: "/settings", label: "Settings" }} />
    </div>
  );
}
