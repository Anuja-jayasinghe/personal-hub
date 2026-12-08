import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { attachments, cheques } from "@/db/schema";
import { ValidationError } from "@/features/shared/validation";
import { extensionFor } from "@/features/vehicles/doc-names";

/** A return CRN is separate from the front/back photos and belongs to one returned cheque. */
export async function chequeReturnFileName(chequeId: string, mimeType: string): Promise<string> {
  const [row] = await db.select({ status: cheques.status }).from(cheques).where(eq(cheques.id, chequeId));
  if (!row) throw new ValidationError("That cheque could not be found.");
  if (!(["bounced", "unrealised", "settled"] as string[]).includes(row.status)) {
    throw new ValidationError("Record the cheque as bounced or unrealised before adding its return CRN.");
  }
  const existing = await db.select({ id: attachments.id }).from(attachments)
    .where(and(eq(attachments.ownerType, "cheque_return"), eq(attachments.ownerId, chequeId)));
  if (existing.length > 0) throw new ValidationError("A return CRN is already attached. Delete it before adding a replacement.");
  return `cheque_return_crn.${extensionFor(mimeType)}`;
}
