import { allows, type Access } from "@/features/people/access";
import { isDemo, requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Arrival } from "@/components/shared/arrival";
import { FirstAddButton, FirstAddProvider } from "@/components/shared/first-add";
import { KeepShown } from "@/components/shared/last-shown";
import { EmptyPage } from "@/components/shell/empty-page";
import { EmptyState, PageHeader } from "@/components/shell/page-header";
import { AddVehicleButton } from "@/components/vehicles/vehicle-form-sheet";
import { densityOf, vehicleGrid } from "@/components/vehicles/grid-shape";
import { KeepTiles } from "@/components/vehicles/kept-photo";
import type { VehicleTile } from "@/components/vehicles/photo-memory";
import { VehicleCard } from "@/components/vehicles/vehicle-card";
import { appConfig, isModuleEnabled } from "@/config/app.config";
import { getRules } from "@/features/settings/queries";
import { loadDocumentKindsOf } from "@/features/vehicles/documents-data";
import { vehicleNote } from "@/features/vehicles/vehicle-note";
import { findVehicleType } from "@/features/vehicles/vehicle-type";
import { todayInAppTz } from "@/lib/format";
import { countByOwner } from "@/features/reminders/by-owner";
import { getReminders } from "@/features/reminders/load";
import { coverPreviews } from "@/features/vehicles/cover-images";
import {
  countArchivedVehicles,
  listAllRecords,
  listCoverSources,
  listVehicles,
} from "@/features/vehicles/queries";
import { notFound } from "next/navigation";
import VehiclesLoading from "./loading";
import "./vehicle-grid.css";

export const metadata: Metadata = { title: "Vehicles" };

async function VehicleList({ showArchived, access }: { showArchived: boolean; access: Access }) {
  const vehicles = listVehicles(showArchived);
  const sample = await isDemo();
  const files = sample || allows(access, "vehicle_documents", "edit");
  const [list, archivedCount, reminders, records, rules, kindsOf, previews] = await Promise.all([
    vehicles,
    countArchivedVehicles(),
    getReminders(),
    listAllRecords(),
    getRules(),
    vehicles.then((all) => loadDocumentKindsOf(files ? all.filter((v) => v.archivedAt === null) : [])),
    vehicles.then(listCoverSources).then(coverPreviews),
  ]);
  // How many reminders each vehicle has (archived vehicles have none: their sources are skipped).
  const due = countByOwner(reminders.results);
  // A vehicle with a date being watched (a renewal, or a service with a next-due date): only these can be "all clear".
  const watched = new Set([...records.renewals, ...records.services.filter((s) => s.nextDueDate !== null)].map((r) => r.vehicleId));
  const today = todayInAppTz(); // after the queries, which opt this render into request time
  // What each vehicle's page will hold, for its loading screen (C444).
  const noteOf = (vehicle: (typeof list)[number]) => {
    const own = <T extends { vehicleId: string }>(rows: T[]) => rows.filter((row) => row.vehicleId === vehicle.id);
    return vehicleNote({ vehicle, access, rules, today, sample, documentKinds: kindsOf(vehicle.id), renewals: own(records.renewals), services: own(records.services), readings: own(records.readings) });
  };
  const tiles = list.map((v): VehicleTile => ({
    photo: v.coverAttachmentId,
    drawn: { id: v.id, vehicleType: v.vehicleType, make: v.make, model: v.model },
    name: v.nickname,
    plate: v.registrationNumber,
    line: `${[v.make, v.model, v.year].filter(Boolean).join(" ") || (findVehicleType(appConfig.vehicles.types, v.vehicleType)?.label ?? "")}${v.archivedAt ? " · archived" : ""}`,
  }));
  const density = densityOf(list.length);

  return (
    <FirstAddProvider empty={list.length === 0 && !showArchived}>
      <PageHeader title="Vehicles" actions={allows(access, "vehicles", "edit") ? <AddVehicleButton /> : undefined} />
      {showArchived ? null : (
        <>
          <KeepShown list="vehicles" count={list.length} />
          <KeepTiles tiles={tiles} />
        </>
      )}
      {list.length === 0 ? (
        showArchived ? (
          <EmptyState title="No archived vehicles" hint="Vehicles you archive (for example when sold) show up here." />
        ) : (
          <EmptyPage
            kind="vehicles"
            title="No vehicles yet"
            hint="Add your first vehicle to start tracking services and renewals."
            action={allows(access, "vehicles", "edit") ? <FirstAddButton>Add vehicle</FirstAddButton> : undefined}
          />
        )
      ) : (
        <Arrival className="@container">
          <ul className={vehicleGrid(list.length)}>
            {list.map((v, index) => (
              <VehicleCard key={v.id} vehicle={v} tile={tiles[index]} i={index} note={noteOf(v)} preview={v.coverAttachmentId ? previews.get(v.coverAttachmentId) : undefined} due={due.get(v.id)} watched={watched.has(v.id)} eager={index < 4} density={density} />
            ))}
          </ul>
        </Arrival>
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
    </FirstAddProvider>
  );
}

async function VehiclesContent({
  searchParams,
}: {
  searchParams: Promise<{ archived?: string }>;
}) {
  const access = await requirePage({ area: "vehicles", level: "see" });
  const { archived } = await searchParams;
  return <VehicleList showArchived={archived === "1"} access={access} />;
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
