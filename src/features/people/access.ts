import type { OwnerType } from "@/lib/owners";

/**
 * Who may do what (S.8, DECISIONS C114). Pure.
 *
 * The owners (ALLOWED_EMAILS) may do everything, including the owner-only parts: meters and the slab
 * rules, Settings, Admin and the downloads. Anyone else gets a level per section: Hidden (no grant),
 * Read only, or Edit (view, add, change and delete).
 */

export const AREAS = [
  { key: "electricity_readings", label: "Electricity readings", hint: "meters, readings and usage" },
  { key: "electricity_bills", label: "Electricity bills", hint: "amounts, due dates and payment status" },
  { key: "bills", label: "Bills & subscriptions", hint: "other bills and recurring payments" },
  { key: "vehicles", label: "Vehicles", hint: "the vehicles, renewals, services and mileage" },
  { key: "vehicle_documents", label: "Vehicle documents", hint: "licences, insurance papers and other files" },
  { key: "reminders", label: "Reminders", hint: "what is due soon, across the parts they can see" },
  { key: "tasks_notes", label: "Tasks & notes", hint: "to-dos and notes" },
  { key: "warranties", label: "Warranties", hint: "shared items, their cover and claims; private items stay yours" },
] as const;

export type Area = (typeof AREAS)[number]["key"];
export type Level = "see" | "edit";
export const LEVELS: readonly Level[] = ["see", "edit"];

export type Access = { owner: true } | { owner: false; grants: Partial<Record<Area, Level>> };

const RANK: Record<Level, number> = { see: 1, edit: 2 };

export function isArea(value: string): value is Area {
  return AREAS.some((a) => a.key === value);
}

export function isLevel(value: string): value is Level {
  return value === "see" || value === "edit";
}

/** True when `access` reaches at least `level` in `area`. Owners always do. */
export function allows(access: Access, area: Area, level: Level): boolean {
  if (access.owner) return true;
  const granted = access.grants[area];
  return granted !== undefined && RANK[granted] >= RANK[level];
}

/** A section, or "owner" for what only the owners may hear about (a sign-up request, N.4). */
export type SourceArea = Area | "owner";

/** True when `access` may see what a reminder source or event source of this area brings. */
export function allowsSourceArea(access: Access, area: SourceArea): boolean {
  return area === "owner" ? access.owner : allows(access, area, "see");
}

/** The sections a person can at least see, in display order. */
export function visibleAreas(access: Access): Area[] {
  return AREAS.map((a) => a.key).filter((key) => allows(access, key, "see"));
}

/**
 * Records only the owners may reach (issue #178, C158): a received cheque and its photos are money, so
 * there is no access section for them and nobody else can be given one. Files, tasks and notes attached
 * to such a record follow the same rule: every check that maps an owner type to a section must ask this first.
 */
export const OWNER_ONLY_OWNER_TYPES: readonly OwnerType[] = ["cheque", "cheque_return"];

export function isOwnerOnlyOwner(ownerType: string | null): boolean {
  return ownerType !== null && (OWNER_ONLY_OWNER_TYPES as readonly string[]).includes(ownerType);
}

/**
 * A task or note on a warranty is the owners' alone (docs/warranties-spec.md, WARR-004): whether an item
 * is private is known only per record, and shared task lists judge by owner type. Files are checked per
 * record instead, so they are not listed here.
 */
function isOwnerOnlyTaskOwner(ownerType: string | null): boolean {
  return ownerType === "warranty" || isOwnerOnlyOwner(ownerType);
}

/** Which section a shared record (task, note, file) belongs to, from what it is attached to. */
export function areaOfOwner(ownerType: OwnerType | null): Area {
  switch (ownerType) {
    case "vehicle":
    case "vehicle_renewal":
    case "vehicle_service":
      return "vehicles";
    case "meter":
      return "electricity_readings";
    case "bill":
    case "subscription":
    case "bill_item":
    case "bill_payment":
      return "bills";
    case "warranty":
      return "warranties";
    default:
      return "tasks_notes";
  }
}

/**
 * Which section a stored file belongs to (S.8, C114): a vehicle's cover photo is part of Vehicles; its
 * other files and a renewal's papers are Vehicle documents; anything else follows what it is attached to.
 * Seeing, adding and deleting a file all use this, so the three can never disagree.
 */
export function areaOfFile(ownerType: OwnerType | null, isCover = false): Area {
  if (ownerType === "vehicle_renewal" || ownerType === "vehicle_service") return "vehicle_documents";
  if (ownerType === "vehicle") return isCover ? "vehicles" : "vehicle_documents";
  return areaOfOwner(ownerType);
}

/** What it takes to act on a shared record of `ownerType` (task, note): "owner" for an owner-only record, else the record's section at `level`. */
export function needOfOwner(ownerType: OwnerType | null, level: Level): "owner" | { area: Area; level: Level } {
  return isOwnerOnlyTaskOwner(ownerType) ? "owner" : { area: areaOfOwner(ownerType), level };
}

/** What it takes to see, add or delete a file attached to `ownerType` (see `areaOfFile`): "owner" for an owner-only record. */
export function needOfFile(ownerType: OwnerType | null, level: Level, isCover = false): "owner" | { area: Area; level: Level } {
  return isOwnerOnlyOwner(ownerType) ? "owner" : { area: areaOfFile(ownerType, isCover), level };
}

/** What every person who has been let in gets, whatever else they were given (C188, C210). */
export const EVERYONE: Readonly<Partial<Record<Area, Level>>> = { electricity_readings: "edit" };

/** Grants as a person's access, ignoring anything not a known section or level. */
export function accessFromGrants(rows: readonly { area: string; level: string }[]): Access {
  const grants: Partial<Record<Area, Level>> = {};
  for (const r of rows) {
    if (!isArea(r.area)) continue;
    if (isLevel(r.level)) grants[r.area] = r.level;
    // Read compatibility during rollout; the migration converts stored Add-only grants to Edit.
    else if (r.level === "add") grants[r.area] = "edit";
  }
  return { owner: false, grants: { ...grants, ...EVERYONE } };
}

/** What a nav link needs (S.8): the rail and the phone bar only show the parts a person can see. */
export const NAV_AREAS: Record<string, readonly Area[]> = {
  electricity: ["electricity_readings"],
  bills: ["bills", "electricity_bills"],
  vehicles: ["vehicles"],
  reminders: ["reminders"],
  tasks: ["tasks_notes"],
  warranties: ["warranties"],
};

/** Nav items only the owners see (issue #178): no section covers them, so nobody else is ever granted them. */
const OWNER_ONLY_NAV: readonly string[] = ["cheques"];

/** True when a nav item (by key) should show; Home and More always do, Settings only for owners. */
export function navItemVisible(access: Access, key: string): boolean {
  if (key === "home" || key === "more") return true;
  if (key === "settings" || OWNER_ONLY_NAV.includes(key)) return access.owner;
  const areas = NAV_AREAS[key];
  return !areas || areas.some((a) => allows(access, a, "see"));
}

/** A task or note shows when the person may see Tasks & notes and, when it is attached, that record's section (S.8). */
export function sharedVisible(access: Access, ownerType: OwnerType | string | null, level: Level = "see"): boolean {
  if (isOwnerOnlyTaskOwner(ownerType)) return access.owner;
  if (!allows(access, "tasks_notes", level)) return false;
  if (!ownerType) return true;
  return allows(access, areaOfOwner(ownerType as OwnerType), "see");
}
