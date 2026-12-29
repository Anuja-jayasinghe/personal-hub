import type { VehicleNote } from "@/components/vehicles/photo-memory";
import { appConfig } from "@/config/app.config";
import type { Vehicle } from "@/db/schema";
import { allows, type Access } from "@/features/people/access";
import { addChoices, hasAddChoice } from "./add-menu";
import { checklistFootnote, newVehicleChecklist } from "./checklist";
import type { DocKind } from "./doc-names";
import { heroEyebrow, heroSubtitle, vehicleFacts } from "./hero-words";
import { paperContext } from "./paper-context";
import { pageOutline, type OutlineRecords } from "./page-outline";
import type { OilRules } from "./service-logic";
import { findVehicleType } from "./vehicle-type";

/** What a vehicle's loading screen may show before the page has come (C444): only what this person sees on the page itself. */
export function vehicleNote({ vehicle, access, rules, today, documentKinds, sample, ...records }: OutlineRecords & { /** The kinds of its own documents: only for a person who may add files. */ documentKinds: readonly DocKind[]; /** The demo shows the checklist as a sample. */ sample: boolean; vehicle: Vehicle; access: Access; rules: OilRules; today: string }): VehicleNote {
  const typeLabel = findVehicleType(appConfig.vehicles.types, vehicle.vehicleType)?.label;
  const choices = addChoices(access);
  const paper = paperContext({ vehicle, access, today, oil: rules, renewals: records.renewals });
  const checklist = newVehicleChecklist({
    can: sample ? { records: true, files: true } : paper.can,
    renewalTypes: records.renewals.map((r) => r.type),
    documentKinds,
    askOdometer: paper.askOdometer,
    archived: vehicle.archivedAt !== null,
  });
  return {
    photo: vehicle.coverAttachmentId,
    drawn: { id: vehicle.id, vehicleType: vehicle.vehicleType, make: vehicle.make, model: vehicle.model },
    words: { name: vehicle.nickname, plate: vehicle.registrationNumber, eyebrow: heroEyebrow(vehicle, typeLabel), subtitle: heroSubtitle(vehicle) },
    facts: vehicleFacts(vehicle, typeLabel),
    outline: pageOutline({ ...records, ignoreEmissionOdometer: vehicle.ignoreEmissionOdometer, rules, today }),
    setup: checklist && { checklist, ctx: paper, sample },
    footnote: checklistFootnote(choices, rules.oilChangeMonths),
    has: { documents: allows(access, "vehicle_documents", "see"), manage: allows(access, "vehicles", "edit"), add: hasAddChoice(choices), km: choices.reading },
  };
}
