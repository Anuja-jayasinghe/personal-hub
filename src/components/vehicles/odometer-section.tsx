import { ChevronRight } from "lucide-react";
import type { CSSProperties } from "react";
import { Sight } from "@/components/shared/arrival";
import { digit, Slot } from "@/components/shared/slot";
import { HISTORY, HISTORY_HEAD, ODOMETER_TILE, WHEEL, WHEELS } from "@/components/vehicles/hero-shape";
import Link from "next/link";
import { OdometerReadingRow } from "@/components/vehicles/odometer-reading-row";
import { AddOdometerSheet } from "@/components/vehicles/vehicle-sheets";
import { OdometerTimeline, SOURCE_NAMES, SourceMarker } from "@/components/vehicles/odometer-timeline";
import { latestPoint, pointKey, toPoints, unfitKeys, withDistances } from "@/features/vehicles/odometer";
import type { VehicleOdometerReading, VehicleRenewal, VehicleService } from "@/db/schema";
import { carriesOdometer } from "@/features/vehicles/renewal-validate";
import { dayMonthIn } from "@/lib/dates";
import { formatDate, todayInAppTz } from "@/lib/format";

const km = (n: number) => `${n.toLocaleString("en-LK")} km`;

/**
 * A vehicle's odometer as dated values from three sources (issue #181): readings typed here, services
 * with an odometer and emission tests with the test-day odometer (edit those in their own sheet). It shows
 * the latest value, the timeline (marker shape = source) and the history with the distance between
 * values. A service or test value that doesn't fit is kept, flagged, and left out of the latest value
 * and the distances. Issue #237: the history rows are tidy lines (date and source on the left, the km on the
 * right) and a typed reading's Edit and Delete are quiet icon buttons inside its row (`OdometerReadingRow`).
 */
export function OdometerSection({
  vehicleId,
  vehicleName,
  ignoreEmissionOdometer = false,
  readings,
  services,
  renewals,
  canAdd,
  canEdit,
}: {
  vehicleId: string;
  vehicleName: string;
  ignoreEmissionOdometer?: boolean;
  /** What the Overview already loaded for this vehicle (V.4: no second round of queries). */
  readings: readonly VehicleOdometerReading[];
  services: readonly VehicleService[];
  renewals: readonly VehicleRenewal[];
  /** Edit in Vehicles: the "Add km" button. A Read-only person has none. */
  canAdd: boolean;
  /** Edit in Vehicles: changing or deleting a typed reading. */
  canEdit: boolean;
}) {
  const today = todayInAppTz();
  // A vehicle whose emission certificates print an inaccurate odometer leaves them out (issue #184).
  const points = toPoints(readings, services, ignoreEmissionOdometer ? [] : renewals.filter((r) => carriesOdometer(r.type)));
  const unfit = unfitKeys(points);
  const fitting = points.filter((p) => !unfit.has(pointKey(p)));
  const latest = latestPoint(fitting);
  // Distances between the values that fit; a flagged value is listed without one.
  const distance = new Map(withDistances(fitting).map((p) => [pointKey(p), p]));
  const history = [...points].reverse(); // newest first
  const rowOf = new Map(readings.map((r) => [r.id, r]));

  return (
    <section aria-labelledby="odometer" className={ODOMETER_TILE}>
      <div className="flex items-center gap-3 xl:h-9">
        <h2 id="odometer" className="text-base font-semibold">
          Odometer
        </h2>
        {canAdd ? (
          <span className="ml-auto">
            <AddOdometerSheet vehicleId={vehicleId} vehicleName={vehicleName} points={points} today={today} />
          </span>
        ) : null}
      </div>
      {latest ? (
        <Sight className={WHEELS}>
          <span role="img" aria-label={`${km(latest.km)}`} className="flex gap-1">
            {String(latest.km)
              .padStart(6, "0")
              .split("")
              .map((d, i, all) => (
                <span
                  key={i}
                  className={`${WHEEL} ${i === all.length - 1 ? "bg-[#9aa6b8] text-black" : "bg-raised"}`}
                >
                  <span className={digit} style={{ "--i": i } as CSSProperties}>
                    {d}
                  </span>
                </span>
              ))}
          </span>
          <span className="font-mono text-xs text-label">
            km · <Slot w={3}>{dayMonthIn(latest.date, today)}</Slot>
            <span className="sr-only"> · {SOURCE_NAMES[latest.source]}</span>
          </span>
        </Sight>
      ) : (
        <p className="text-sm text-muted-foreground">
          No readings yet.{canAdd ? " Add one with the date you read it, so an old value is never mistaken for today’s." : ""}
        </p>
      )}

      <OdometerTimeline points={points} unfit={unfit} />

      {history.length > 0 ? (
        // In its tile on a computer the history takes the place of the reading and the chart, and scrolls there; shut, it stands beside the chart's key (C442).
        <details className={HISTORY}>
          <summary className={HISTORY_HEAD}>
            <ChevronRight aria-hidden className="size-4 text-label transition-transform group-open:rotate-90 motion-reduce:transition-none" />
            History <Slot w={1.25}>({history.length})</Slot>
          </summary>
          <ul tabIndex={0} aria-label="Odometer history, newest first" className="hub-scroll-fade flex flex-col divide-y border-t outline-none focus-visible:ring-2 focus-visible:ring-ring max-xl:[mask-image:none] xl:absolute xl:inset-x-0 xl:top-9 xl:bottom-0 xl:overflow-y-auto xl:[scrollbar-width:none]">
            {history.map((p) => {
              const row = p.source === "reading" && canEdit ? rowOf.get(p.id) : undefined;
              const bad = unfit.has(pointKey(p));
              const since = distance.get(pointKey(p));
              return (
                <OdometerReadingRow key={pointKey(p)} reading={row} points={points} today={today} dateLabel={formatDate(p.date)} spare={canEdit}>
                  <div className="flex items-center gap-3">
                    <SourceMarker source={p.source} unfit={bad} />
                    <span className="sr-only">{SOURCE_NAMES[p.source]}</span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="flex flex-wrap items-baseline gap-x-2.5 text-sm">
                        <span className="font-medium whitespace-nowrap">{formatDate(p.date)}</span>
                        {p.source === "service" || p.source === "emission" ? (
                          <Link
                            href={`/vehicles/${vehicleId}?item=${p.source === "service" ? "service" : "renewal"}:${p.id}`}
                            scroll={false}
                            className="-my-2 inline-flex min-h-11 items-center rounded-sm text-muted-foreground underline-offset-2 outline-none hover:text-foreground hover:underline focus-visible:ring-2 focus-visible:ring-ring"
                          >
                            {p.label ?? SOURCE_NAMES[p.source]}
                          </Link>
                        ) : p.label ? (
                          <span className="text-muted-foreground">{p.label}</span>
                        ) : null}
                      </span>
                      {bad ? (
                        <span className="font-mono text-[0.65625rem] tracking-wide text-status-overdue uppercase">Doesn&apos;t fit</span>
                      ) : since && since.sinceKm !== null && since.sinceDays !== null ? (
                        <span className="text-xs text-muted-foreground">
                          +{km(since.sinceKm)} in {since.sinceDays} day{since.sinceDays === 1 ? "" : "s"}
                        </span>
                      ) : null}
                    </span>
                    <span className={`shrink-0 font-mono text-[0.8125rem] font-semibold tabular-nums md:text-sm ${bad ? "text-status-overdue line-through decoration-1" : ""}`}>{km(p.km)}</span>
                  </div>
                </OdometerReadingRow>
              );
            })}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
