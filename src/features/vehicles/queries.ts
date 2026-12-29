import "server-only";
import { asc, count, desc, eq, inArray, isNotNull, isNull, sql } from "drizzle-orm";
import { cache } from "react";
import { connection } from "next/server";
import { readDb, type Db } from "@/db/read";
import { attachments, vehicleOdometerReadings, vehicleRenewals, vehicleServices, vehicles } from "@/db/schema";
import { plateKey } from "./plate";
import { UUID_RE } from "@/features/shared/validation";
import { withTypeName } from "./service-types";

/** Active vehicles, or archived ones (sold; hidden, no reminders, history kept: DECISIONS C48). */
export async function listVehicles(archived: boolean) {
  await connection();
  const db = await readDb();
  return db
    .select()
    .from(vehicles)
    .where(archived ? isNotNull(vehicles.archivedAt) : isNull(vehicles.archivedAt))
    .orderBy(asc(sql`lower(${vehicles.nickname})`));
}

/** Where the cover photos of these vehicles are kept, for `coverPreviews`. */
export async function listCoverSources(list: { coverAttachmentId: string | null }[]) {
  const ids = list.flatMap((v) => v.coverAttachmentId ?? []);
  if (ids.length === 0) return [];
  await connection();
  const db = await readDb();
  return db
    .select({ id: attachments.id, bucket: attachments.bucket, storagePath: attachments.storagePath, sizeBytes: attachments.sizeBytes })
    .from(attachments)
    .where(inArray(attachments.id, ids));
}

export async function countArchivedVehicles(): Promise<number> {
  await connection();
  const db = await readDb();
  const [row] = await db.select({ n: count() }).from(vehicles).where(isNotNull(vehicles.archivedAt));
  return row?.n ?? 0;
}

/** One vehicle by id, or null when the id is not a uuid or nothing matches. */
/** A vehicle by its id or by its plate as written in its address ("cab-1234", S.6). */
export async function getVehicle(idOrPlate: string) {
  await connection();
  const db = await readDb();
  if (UUID_RE.test(idOrPlate)) {
    const [row] = await db.select().from(vehicles).where(eq(vehicles.id, idOrPlate));
    return row ?? null;
  }
  const key = plateKey(decodeURIComponent(idOrPlate));
  if (!key) return null;
  const [row] = await db
    .select()
    .from(vehicles)
    .where(sql`upper(regexp_replace(coalesce(${vehicles.registrationNumber}, ''), '[^a-zA-Z0-9]', '', 'g')) = ${key}`)
    .limit(1);
  return row ?? null;
}

/** A vehicle's service records, newest first. */
export const listServices = cache(async (vehicleId: string) => {
  await connection();
  const db = await readDb();
  const rows = await db
    .select()
    .from(vehicleServices)
    .where(eq(vehicleServices.vehicleId, vehicleId))
    .orderBy(desc(vehicleServices.serviceDate), desc(vehicleServices.createdAt));
  return rows.map(withTypeName);
});

/** Every service record of every ACTIVE (not archived) vehicle, with the vehicle's nickname. For reminders. */
export async function listServicesOfActiveVehicles(from?: Db) {
  await connection();
  const db = from ?? (await readDb());
  const rows = await db
    .select({
      id: vehicleServices.id,
      vehicleId: vehicleServices.vehicleId,
      nickname: vehicles.nickname,
      serviceDate: vehicleServices.serviceDate,
      serviceType: vehicleServices.serviceType,
      nextDueDate: vehicleServices.nextDueDate,
      createdAt: vehicleServices.createdAt,
    })
    .from(vehicleServices)
    .innerJoin(vehicles, eq(vehicles.id, vehicleServices.vehicleId))
    .where(isNull(vehicles.archivedAt));
  return rows.map(withTypeName);
}

/** A vehicle's renewals, latest expiry first (current and past; split with renewal-logic). */
export const listRenewals = cache(async (vehicleId: string) => {
  await connection();
  const db = await readDb();
  return db
    .select()
    .from(vehicleRenewals)
    .where(eq(vehicleRenewals.vehicleId, vehicleId))
    .orderBy(desc(vehicleRenewals.expiryDate), desc(vehicleRenewals.createdAt));
});

/** Every renewal of every ACTIVE (not archived) vehicle, with the vehicle's nickname. For reminders. */
export async function listRenewalsOfActiveVehicles(from?: Db) {
  await connection();
  const db = from ?? (await readDb());
  return db
    .select({
      id: vehicleRenewals.id,
      vehicleId: vehicleRenewals.vehicleId,
      nickname: vehicles.nickname,
      type: vehicleRenewals.type,
      expiryDate: vehicleRenewals.expiryDate,
      renewedAt: vehicleRenewals.renewedAt,
      createdAt: vehicleRenewals.createdAt,
    })
    .from(vehicleRenewals)
    .innerJoin(vehicles, eq(vehicles.id, vehicleRenewals.vehicleId))
    .where(isNull(vehicles.archivedAt));
}

/** A vehicle's dated odometer readings, newest first. (Services with an odometer count too: see odometer.ts.) */
export const listOdometerReadings = cache(async (vehicleId: string) => {
  await connection();
  const db = await readDb();
  return db
    .select()
    .from(vehicleOdometerReadings)
    .where(eq(vehicleOdometerReadings.vehicleId, vehicleId))
    .orderBy(desc(vehicleOdometerReadings.readingDate), desc(vehicleOdometerReadings.createdAt));
});

/** What the list needs from every vehicle's records: which can be "all clear", and what each page will hold (C444). Newest first, as on the page. */
export async function listAllRecords() {
  await connection();
  const db = await readDb();
  const r = vehicleRenewals;
  const s = vehicleServices;
  const o = vehicleOdometerReadings;
  const [renewals, services, readings] = await Promise.all([
    db
      .select({ id: r.id, vehicleId: r.vehicleId, type: r.type, provider: r.provider, startDate: r.startDate, expiryDate: r.expiryDate, amount: r.amount, renewedAt: r.renewedAt, odometerKm: r.odometerKm, createdAt: r.createdAt })
      .from(r)
      .orderBy(desc(r.expiryDate), desc(r.createdAt)),
    db
      .select({ id: s.id, vehicleId: s.vehicleId, serviceDate: s.serviceDate, serviceType: s.serviceType, garage: s.garage, odometerKm: s.odometerKm, cost: s.cost, nextDueDate: s.nextDueDate, createdAt: s.createdAt })
      .from(s)
      .orderBy(desc(s.serviceDate), desc(s.createdAt)),
    db.select({ id: o.id, vehicleId: o.vehicleId, readingDate: o.readingDate, km: o.km, note: o.note, createdAt: o.createdAt }).from(o),
  ]);
  return { renewals, services: services.map(withTypeName), readings };
}
