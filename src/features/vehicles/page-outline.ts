import { carriesOdometer } from "./renewal-validate";
import { pointKey, toPoints, unfitKeys } from "./odometer";
import { glanceCards, isBlank, oilState, type OverviewRenewal, type OverviewService } from "./overview";
import type { OilRules } from "./service-logic";

/**
 * What stands on a vehicle's Overview, without the values: how many date cards and how many lines each has, the
 * services shown, the odometer's parts (C444). The list works it out for every vehicle, so the loading screen draws
 * exactly what will come and nothing moves when it does. Pure.
 */
export type PageOutline = {
  blank: boolean;
  /** One entry per date card, in order: its small lines under the title. */
  cards: { lines: number; ring: boolean }[];
  /** Services shown at first, and whether there are more. */
  services: number;
  moreServices: boolean;
  /** Dated odometer values; the chart needs two, the reading one that fits. */
  points: number;
  reading: boolean;
};

export const SERVICES_SHOWN = 3;

export type OutlineRecords = {
  renewals: readonly (OverviewRenewal & { odometerKm: number | null })[];
  services: readonly OverviewService[];
  readings: readonly { id: string; readingDate: string; km: number; note: string | null; createdAt: Date }[];
};

export function pageOutline({ renewals, services, readings, ignoreEmissionOdometer, rules, today }: OutlineRecords & { ignoreEmissionOdometer: boolean; rules: OilRules; today: string }): PageOutline {
  const points = toPoints(readings, services, ignoreEmissionOdometer ? [] : renewals.filter((r) => carriesOdometer(r.type)));
  const unfit = unfitKeys(points);
  const fitting = points.filter((p) => !unfit.has(pointKey(p)));
  const blank = isBlank({ renewals, services, readings });
  const cards = blank ? [] : glanceCards({ today, renewals, oil: oilState(services, rules, today, fitting), hasAnyRecord: true });
  return {
    blank,
    cards: cards.map((c) => ({ ring: c.days !== null, lines: [c.dateLine, c.days === null && c.sub, c.km].filter(Boolean).length })),
    services: Math.min(services.length, SERVICES_SHOWN),
    moreServices: services.length > SERVICES_SHOWN,
    points: points.length,
    reading: fitting.length > 0,
  };
}
