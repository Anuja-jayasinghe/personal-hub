import { allows } from "@/features/people/access";
import { requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { AddVehicleButton } from "@/components/vehicles/vehicle-form-sheet";
import { VehicleCard } from "@/components/vehicles/vehicle-card";
import { isModuleEnabled } from "@/config/app.config";
import { countByOwner } from "@/features/reminders/by-owner";
import { getReminders } from "@/features/reminders/load";
import { coverPreviews } from "@/features/vehicles/cover-images";
import {
  countArchivedVehicles,
  listCoverSources,
  listVehicles,
  vehiclesWithDates,
} from "@/features/vehicles/queries";
import { notFound } from "next/navigation";
import VehiclesLoading from "./loading";
import "./vehicle-grid.css";

export const metadata: Metadata = { title: "Vehicles" };

async function VehicleList({ showArchived }: { showArchived: boolean }) {
  const vehicles = listVehicles(showArchived);
  const [list, archivedCount, reminders, watched, previews] = await Promise.all([
    vehicles,
    countArchivedVehicles(),
    getReminders(),
    vehiclesWithDates(),
    vehicles.then(listCoverSources).then(coverPreviews),
  ]);
  // How many reminders each vehicle has (archived vehicles have none: their sources are skipped).
  const due = countByOwner(reminders.results);
  const count = list.length;
  const density = count >= 16 ? "dense" : "few";
  // Two rows that fill a large screen: two, three or four across, by how many there are (C433, C435).
  const layout = [
    "vehicle-grid",
    count >= 16 ? "vehicle-grid--dense" : count >= 7 ? "vehicle-grid--balanced" : count > 1 ? "vehicle-grid--quad" : "",
    count === 5 || count === 6 ? "vehicle-grid--trio" : "",
    count > 2 && count < 16 ? "vehicle-grid--rows" : "",
  ];

  return (
    <>
      {list.length === 0 ? (
        <EmptyState
          title={showArchived ? "No archived vehicles" : "No vehicles yet"}
          hint={
            showArchived
              ? "Vehicles you archive (for example when sold) show up here."
              : "Add your first vehicle to start tracking services and renewals."
          }
        />
      ) : (
        <div className="@container">
          <ul className={layout.filter(Boolean).join(" ")}>
            {list.map((v, index) => (
              <VehicleCard key={v.id} vehicle={v} preview={v.coverAttachmentId ? previews.get(v.coverAttachmentId) : undefined} due={due.get(v.id)} watched={watched.has(v.id)} eager={index < 4} density={density} />
            ))}
          </ul>
        </div>
      )}
      {showArchived ? (
        <Link
          href="/vehicles"
          className="text-sm underline-offset-2 hover:underline"
        >
          ← Back to active vehicles
        </Link>
      ) : archivedCount > 0 ? (
        <Link
          href="/vehicles?archived=1"
          className="text-sm text-muted-foreground underline-offset-2 hover:underline"
        >
          Show archived ({archivedCount})
        </Link>
      ) : null}
    </>
  );
}

async function VehiclesContent({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const access = await requirePage({ area: "vehicles", level: "see" });
  const { archived } = await searchParams;
  return (
    <>
      <PageHeader
        title="Vehicles"
        actions={
          allows(access, "vehicles", "edit") ? (
            <AddVehicleButton />
          ) : undefined
        }
      />
      <VehicleList showArchived={archived === "1"} />
    </>
  );
}

export default function VehiclesPage(props: PageProps<"/vehicles">) {
  if (!isModuleEnabled("vehicles")) notFound();

  return (
    <>
      <Suspense fallback={<VehiclesLoading />}>
        <VehiclesContent
          searchParams={props.searchParams as Promise<{ archived?: string }>}
        />
      </Suspense>
    </>
  );
}
