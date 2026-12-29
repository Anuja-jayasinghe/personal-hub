"use client";

import { Pencil } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";
import { HoldButton } from "@/components/shared/hold-button";
import { HOLD_SECONDS } from "@/components/shared/hold";
import { SheetPanel } from "@/components/shared/sheet-button";
import { useDeleteSoon, UnlessDeleted } from "@/components/shared/undo-toast";
import { Button } from "@/components/ui/button";
import { OdometerForm } from "@/components/vehicles/odometer-form";
import type { VehicleOdometerReading } from "@/db/schema";
import type { OdometerPoint } from "@/features/vehicles/odometer";
import { deleteOdometerReading, updateOdometerReading } from "@/features/vehicles/odometer-actions";

/**
 * One row of the odometer history (issue #237). The row's own content arrives as `children`, drawn on the server.
 * For a reading the signed-in person may change (`reading` is given), a quiet pencil at the end of the row opens its
 * sheet: change it, or hold to delete it, with Undo (C350). Service and emission values have no button here: they
 * are edited in their own sheet.
 */
export function OdometerReadingRow({ reading, points, today, dateLabel, spare = false, children }: { reading?: VehicleOdometerReading; /** Every dated km of the vehicle. */ points: readonly OdometerPoint[]; today: string; dateLabel: string; /** A row with no button keeps its room, so the km of every row line up. */ spare?: boolean; children: ReactNode }) {
  const [editing, setEditing] = useState(false);
  const deleteSoon = useDeleteSoon();
  const line = useRef<HTMLDivElement>(null);
  const row = (
    <li className="px-2.5 py-2 md:px-4 xl:px-0">
      <div ref={line} className="flex items-center gap-2">
        <div className="min-w-0 flex-1">{children}</div>
        {reading ? (
          <Button type="button" variant="ghost" className="-my-1 size-11 shrink-0 text-muted-foreground md:size-9" aria-label={`Edit the reading from ${dateLabel}`} onClick={() => setEditing(true)}>
            <Pencil aria-hidden />
          </Button>
        ) : spare ? (
          <span aria-hidden className="w-11 shrink-0 md:w-9" />
        ) : null}
      </div>
      {reading ? (
        <SheetPanel growFrom={line} open={editing} onOpenChange={setEditing} title="Odometer reading" crumb="/ Odometer" bare>
          {(close) => (
            <>
              <OdometerForm action={updateOdometerReading} reading={reading} points={points} today={today} onDone={close} />
              <HoldButton
                label="Hold to delete"
                seconds={HOLD_SECONDS.undoable}
                className="mt-3"
                onDone={() => {
                  const fd = new FormData();
                  fd.set("id", reading.id);
                  close();
                  deleteSoon(reading.id, `Reading of ${dateLabel} deleted.`, () => deleteOdometerReading(fd));
                }}
              />
            </>
          )}
        </SheetPanel>
      ) : null}
    </li>
  );
  return reading ? <UnlessDeleted id={reading.id}>{row}</UnlessDeleted> : row;
}
