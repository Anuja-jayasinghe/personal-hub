import "server-only";
import { connection } from "next/server";
import { isModuleEnabled } from "@/config/app.config";
import { billsPaper } from "@/features/bills/paper";
import { listBillItems } from "@/features/bills/queries";
import { listWaitingCheques } from "@/features/cheques/queries";
import { listAllBills, listAllReadings, listLiveSwitches, listMeters } from "@/features/electricity/queries";
import { billPeriods } from "@/features/electricity/periods";
import { electricitySnapshot } from "@/features/electricity/snapshot";
import { toReading, wholeUnits } from "@/features/electricity/usage";
import { getHiddenTiles, type TileKey } from "@/features/home/choices";
import { billsSum, chequesSum, discThings, vehiclesSum } from "@/features/home/disc";
import { billsTile, checkDots, chequesTile, meterCheckDue, nextUp, setupSteps, vehiclesTile, type TileText } from "@/features/home/home";
import { allows, navItemVisible } from "@/features/people/access";
import { getReminders } from "@/features/reminders/load";
import { getRules } from "@/features/settings/queries";
import { listVehicles } from "@/features/vehicles/queries";
import { pictureOf } from "@/features/warranties/kinds";
import { leadCover, warrantyState } from "@/features/warranties/logic";
import { listWarranties } from "@/features/warranties/queries";
import { getAccess } from "@/lib/auth";
import { toCents } from "@/lib/decimal";
import { hourInAppTz, shortMoney } from "@/lib/format";

export type HomeTile = TileText & { key: TileKey; href: string };

/**
 * Everything Home shows, read once at request time. Only what this person may see (S.8, C114): the reminders
 * arrive filtered by section, and each tile's records are read only with its grant. Signed-out visitors and
 * people waiting for approval read the demo through `readDb()` inside these queries.
 */
export async function loadHome() {
  await connection();
  const access = (await getAccess()) ?? { owner: false as const, grants: {} };
  const electricityOn = isModuleEnabled("electricity") && allows(access, "electricity_readings", "see");
  const seeItems = isModuleEnabled("bills") && allows(access, "bills", "see");
  const seeElectricityBills = isModuleEnabled("bills") && electricityOn && allows(access, "electricity_bills", "see");
  const seeVehicles = isModuleEnabled("vehicles") && navItemVisible(access, "vehicles");
  const seeCheques = isModuleEnabled("cheques") && access.owner;
  const seeWarranties = isModuleEnabled("warranties") && allows(access, "warranties", "see");

  const [meters, readings, bills, switches, reminders, rules, items, waiting, vehicles, warranties, hidden] = await Promise.all([
    electricityOn ? listMeters(false) : Promise.resolve([]),
    electricityOn ? listAllReadings() : Promise.resolve([]),
    electricityOn ? listAllBills() : Promise.resolve([]),
    electricityOn ? listLiveSwitches() : Promise.resolve([]),
    getReminders(),
    getRules(),
    seeItems ? listBillItems(false) : Promise.resolve([]),
    seeCheques ? listWaitingCheques() : Promise.resolve([]),
    seeVehicles ? listVehicles(false) : Promise.resolve([]),
    // Its own access rule is in the query: a private item never comes for anyone but an owner.
    seeWarranties ? listWarranties(access) : Promise.resolve([]),
    getHiddenTiles(),
  ]);
  const { today, results } = reminders;
  const snap = electricitySnapshot({ meters, readings, bills, switches, rules, today });
  const { checkEveryDays } = rules;

  // First day: until every meter has a bill and a reading after it, Home shows the setup steps.
  const steps = setupSteps({
    meters: meters.length,
    bills: meters.filter((m) => snap.data.get(m.id)!.last).length === meters.length && meters.length > 0 ? 1 : 0,
    readingsSinceBill: meters.length > 0 && meters.every((m) => snap.data.get(m.id)!.usage.state === "ok") ? 1 : 0,
  });
  // The first-day steps open Settings, which is the owner's only (S.8).
  const settingUp = electricityOn && access.owner && steps.some((s) => !s.done);

  const checks = meters.map((m) => ({ meterName: m.name, dueDate: meterCheckDue(snap.data.get(m.id)!.readingRows[0]?.date ?? null, checkEveryDays, today) }));
  const rows = nextUp({ reminders: results, checks, today });

  const tiles: HomeTile[] = [];
  const sums: Parameters<typeof discThings>[0]["sums"] = { vehicles: vehiclesSum(rows) };
  if (seeItems || seeElectricityBills) {
    // The Bills page's own "to pay", over only the parts this person may see.
    const paper = billsPaper({ items, payments: [], itemNames: new Map(), electricityBills: seeElectricityBills ? bills : [], meters, today });
    const toPay = { cents: paper.toPayCents, count: paper.toPay.length, withoutAmount: paper.withoutAmount };
    tiles.push({ key: "bills", href: "/bills", ...billsTile(toPay, (c) => shortMoney(c / 100)) });
    sums.bills = billsSum(toPay);
  }
  if (seeVehicles) tiles.push({ key: "vehicles", href: "/vehicles", ...vehiclesTile(rows) });
  if (seeCheques) {
    const tile = chequesTile(waiting, today);
    tiles.push({ key: "cheques", href: "/cheques", ...tile });
    sums.cheques = chequesSum(tile.figure);
  }

  // The turntable of the computer's Home (C470).
  const disc = discThings({
    rows,
    results,
    items: reminders.items,
    vehicles,
    billItems: items,
    electricityBills: bills,
    cheques: waiting,
    warranties: warranties.flatMap((w) => {
      const endsOn = leadCover(w.covers, today)?.endsOn;
      return endsOn ? [{ id: w.id, name: w.name, kind: pictureOf(w.kind, w.name), endsOn, share: warrantyState(w.purchasedOn, endsOn, today).share }] : [];
    }),
    metered: meters.length > 0,
    hidden,
    sums,
    today,
  });

  const period = billPeriods(
    meters.map((m) => ({
      id: m.id,
      bills: bills.filter((b) => b.meterId === m.id).map((b) => ({ billDate: b.billDate, readingDate: b.readingDate, currentReading: wholeUnits(toCents(b.currentReading)), units: toCents(b.units), createdAt: b.createdAt })),
      readings: readings.filter((r) => r.meterId === m.id).map(toReading),
    })),
    today,
  ).at(-1)!;

  return {
    today,
    hour: hourInAppTz(),
    snap,
    meters,
    steps,
    settingUp,
    /** Nothing but electricity: the page is filled with the check and the cycle instead. */
    hasSections: seeItems || seeElectricityBills || seeVehicles || seeCheques,
    rows,
    disc,
    canSeeReminders: allows(access, "reminders", "see"),
    tiles: tiles.filter((t) => !hidden.includes(t.key)),
    period,
    cycleDays: rules.billingCycleDays,
    nearUnits: rules.nearUnits,
    check: checkDots(meters.map((m) => (snap.checks.get(m.id)!.state === "known" ? (snap.checks.get(m.id) as { days: number }).days : null)), checkEveryDays),
    failedSources: reminders.failedSources,
  };
}

export type HomeData = Awaited<ReturnType<typeof loadHome>>;
