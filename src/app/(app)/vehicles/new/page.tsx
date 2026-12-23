import { requirePage } from "@/lib/auth";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageHeader } from "@/components/shell/page-header";
import { VehicleForm } from "@/components/vehicles/vehicle-form";
import { Skeleton } from "@/components/ui/skeleton";
import { appConfig, isModuleEnabled } from "@/config/app.config";
import { createVehicle } from "@/features/vehicles/actions";

export const metadata: Metadata = { title: "Add vehicle" };

async function NewVehicle() {
  await requirePage({ area: "vehicles", level: "edit" });
  return <VehicleForm action={createVehicle} fuelTypes={appConfig.vehicles.fuelTypes} vehicleTypes={appConfig.vehicles.types} />;
}

export default function NewVehiclePage() {
  if (!isModuleEnabled("vehicles")) notFound();
  return (
    <>
      <PageHeader title="Add vehicle" description="Only the nickname is required; fill in the rest if you like." />
      <div className="max-w-3xl">
        <Suspense fallback={<Skeleton className="h-96 w-full rounded-2xl" aria-label="Loading" />}>
          <NewVehicle />
        </Suspense>
      </div>
    </>
  );
}
