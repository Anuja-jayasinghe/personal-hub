import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { Fresh } from "@/components/warranties/fresh";
import { WarrantyForm } from "@/components/warranties/warranty-form";
import { isModuleEnabled } from "@/config/app.config";
import { requirePage } from "@/lib/auth";
import { todayInAppTz } from "@/lib/format";

export const metadata: Metadata = { title: "New warranty" };

async function NewWarranty() {
  await connection();
  const access = await requirePage({ area: "warranties", level: "edit" });
  const today = todayInAppTz();
  return (
    <Fresh>
      <WarrantyForm
        today={today}
        files={[]}
        chooseVisibility={access.owner}
        initial={{ name: "", kind: "fridge", mode: "length", purchasedOn: today, months: "12", endsOn: "", seller: "", serialNumber: "", visibility: "private" }}
      />
    </Fresh>
  );
}

export default function NewWarrantyPage() {
  if (!isModuleEnabled("warranties")) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-3xl" aria-label="Loading" />}>
      <NewWarranty />
    </Suspense>
  );
}
