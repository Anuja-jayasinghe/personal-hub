import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ChequeForm } from "@/components/cheques/cheque-form";
import { Fresh } from "@/components/shared/fresh";
import { Skeleton } from "@/components/ui/skeleton";
import { isModuleEnabled } from "@/config/app.config";
import { requirePage } from "@/lib/auth";

export const metadata: Metadata = { title: "Add a cheque" };

async function Add() {
  await connection();
  await requirePage("owner");
  return (
    <Fresh>
      <ChequeForm initial={{ kind: "regular", fromParty: "", bank: "", amount: "", chequeDate: "", note: "", status: "waiting" }} />
    </Fresh>
  );
}

export default function NewChequePage() {
  if (!isModuleEnabled("cheques")) notFound();
  return (
    <Suspense fallback={<Skeleton className="h-64 w-full rounded-3xl" aria-label="Loading" />}>
      <Add />
    </Suspense>
  );
}
