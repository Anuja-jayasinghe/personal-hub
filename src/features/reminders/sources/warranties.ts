import "server-only";
import { isModuleEnabled } from "@/config/app.config";
import { listCoversForReminders } from "@/features/warranties/queries";
import { warrantyReminders } from "@/features/warranties/reminders";
import type { Visibility } from "@/features/warranties/validate";
import { todayInAppTz } from "@/lib/format";
import type { ReminderSource } from "../engine";

/**
 * Warranty covers about to end. Two sources so that who hears them is decided by section alone, with no
 * per-person filtering here: shared items belong to Warranties, private ones to "owner" (`SOURCE_AREA`).
 */
function source(key: string, visibility: Visibility): ReminderSource {
  return {
    key,
    label: "Warranties",
    async load(from) {
      if (!isModuleEnabled("warranties")) return [];
      return warrantyReminders(await listCoversForReminders(visibility, from?.db), from?.today ?? todayInAppTz());
    },
  };
}

export const warrantiesSource = source("warranties", "shared");
export const privateWarrantiesSource = source("warranties-private", "private");
