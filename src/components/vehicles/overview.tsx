import { GlanceCards } from "@/components/vehicles/glance-cards";
import { NewVehicleChecklist } from "@/components/vehicles/new-vehicle-checklist";
import { OverviewServices } from "@/components/vehicles/overview-services";
import { ScrollToAnchor } from "@/components/vehicles/scroll-to-anchor";
import { OdometerSection } from "@/components/vehicles/odometer-section";
import { TILE_ROW } from "@/components/vehicles/hero-shape";
import { VehicleDetailsCard, VehicleDetailsTile } from "@/components/vehicles/vehicle-details-card";
import { appConfig } from "@/config/app.config";
import type { Vehicle } from "@/db/schema";
import type { HubRules } from "@/features/settings/rules";
import type { AddChoices } from "@/features/vehicles/add-menu";
import { loadDocumentKinds } from "@/features/vehicles/documents-data";
import type { PaperContext } from "@/features/vehicles/paper-flow";
import { itemHref } from "@/features/vehicles/overview";
import { loadOverviewData } from "@/features/vehicles/overview-data";
import { buildOverviewModel } from "@/features/vehicles/overview-model";
import { RENEWALS_ANCHOR } from "@/features/vehicles/tabs";
import { vehiclePath } from "@/features/vehicles/plate";
import { findVehicleType } from "@/features/vehicles/vehicle-type";
import { isDemo } from "@/lib/auth";
import { dayMonthIn } from "@/lib/dates";
import { plainAmount, todayInAppTz } from "@/lib/format";

/**
 * The Overview of a vehicle (C149, redesigned C272, C442): the due dates soonest first, then the odometer, the
 * latest services and the vehicle's details, three equal tiles on a computer and one under the other on a phone. Everything is worked out here on
 * the server from the vehicle's own rows; the browser gets plain values. Use inside <Suspense>.
 */

const SERVICES_SHOWN = 3;
export async function VehicleOverview({
  vehicle,
  rules,
  paper,
  choices,
  canEdit,
}: {
  vehicle: Vehicle;
  rules: HubRules;
  /** What the person may add (worked out on the server): the checklist offers only those kinds. */
  paper: PaperContext;
  choices: AddChoices;
  /** Edit in Vehicles: changing or deleting a typed odometer reading. */
  canEdit: boolean;
}) {
  // The demo shows the checklist as a sample (it adds nothing); a real see-only person never gets one.
  const sample = await isDemo();
  const can = sample ? { records: true, files: true } : paper.can;
  // The kinds of the vehicle's own documents are only read for a person who may add papers as files, and only for a vehicle still in use.
  const [data, documentKinds] = await Promise.all([
    loadOverviewData(vehicle.id, vehicle.ignoreEmissionOdometer),
    can.files && !vehicle.archivedAt ? loadDocumentKinds(vehicle.id, vehicle.coverAttachmentId) : Promise.resolve([]),
  ]);
  const today = todayInAppTz(); // after the queries, which opt this render into request time
  const basePath = vehiclePath(vehicle);
  const { renewals, services, readings, fitting } = data;

  const model = buildOverviewModel({
    today,
    timeZone: appConfig.timeZone,
    archived: vehicle.archivedAt !== null,
    renewals,
    services,
    readings,
    fitting,
    documentKinds,
    rules,
    renewalLeadDays: new Map(appConfig.vehicles.renewalTypes.map((t) => [t.label, t.leadDays])),
    can,
    choices,
    askOdometer: paper.askOdometer,
  });
  const { blank, cards, checklist, footnote } = model;
  const type = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType);

  return (
    <div className="flex flex-col gap-3 md:gap-4">
      <ScrollToAnchor />
      {blank ? (
        checklist ? (
          <NewVehicleChecklist checklist={checklist} ctx={paper} note={footnote} readOnly={sample} />
        ) : (
          <p className="px-1 text-sm text-muted-foreground">Nothing recorded yet.{footnote ? ` ${footnote}` : ""}</p>
        )
      ) : (
        <>
          <div id={RENEWALS_ANCHOR} className="scroll-mt-4">
            <GlanceCards cards={cards} basePath={basePath} />
          </div>
          {checklist ? <NewVehicleChecklist checklist={checklist} ctx={paper} note={null} readOnly={sample} /> : null}
        </>
      )}

      {blank ? null : (
        <div className={`grid gap-3 md:gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-3 xl:items-stretch ${TILE_ROW}`}>
          <div className="min-w-0">
            <OdometerSection
              vehicleId={vehicle.id}
              vehicleName={vehicle.nickname}
              ignoreEmissionOdometer={vehicle.ignoreEmissionOdometer}
              readings={readings}
              services={services}
              renewals={renewals}
              canAdd={choices.reading}
              canEdit={canEdit}
            />
          </div>

          <div className="flex min-w-0 flex-col gap-3 md:gap-4 xl:contents">
            {model.show.services ? (
              <OverviewServices
                firstShown={SERVICES_SHOWN}
                add={
                  choices.service
                    ? {
                        vehicleId: vehicle.id,
                        vehicleName: vehicle.nickname,
                        serviceTypes: appConfig.vehicles.serviceTypes,
                        defaultDate: today,
                        oil: { oilChangeMonths: rules.oilChangeMonths, oilChangeKm: rules.oilChangeKm, oilChangeTypes: rules.oilChangeTypes },
                        canAttach: paper.can.files,
                      }
                    : null
                }
                rows={services.map((s) => ({
                  id: s.id,
                  title: s.serviceType,
                  detail: [dayMonthIn(s.serviceDate, today), s.odometerKm !== null ? `${s.odometerKm.toLocaleString("en-LK")} km` : null].filter(Boolean).join(" · "),
                  garage: s.garage?.trim() || null,
                  cost: s.cost !== null ? plainAmount(Number(s.cost)) : null,
                  href: itemHref(basePath, { kind: "service", id: s.id }),
                }))}
              />
            ) : null}
            <VehicleDetailsTile vehicle={vehicle} typeLabel={type?.label} />
            <VehicleDetailsCard vehicle={vehicle} typeLabel={type?.label} className="lg:hidden" />
          </div>
        </div>
      )}

      {/* A vehicle with nothing recorded has no columns, so its details card stands on its own. */}
      {blank ? <VehicleDetailsCard vehicle={vehicle} typeLabel={type?.label} /> : null}
    </div>
  );
}
