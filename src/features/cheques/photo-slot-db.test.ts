import { describe, expect, it } from "vitest";
import { attachments, cheques } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

describe("cheque photo slot index", () => {
  it("refuses two uploads for the same side even when their image extensions differ", async () => {
    const { db } = await makeTestDb();
    const [cheque] = await db.insert(cheques).values({ fromParty: "Example Payer", amount: "100.00", chequeDate: "2026-12-05" }).returning({ id: cheques.id });
    const photo = (fileName: string) => ({
      ownerType: "cheque",
      ownerId: cheque.id,
      storagePath: `cheque/${cheque.id}/${crypto.randomUUID()}-${fileName}`,
      fileName,
      mimeType: "image/jpeg",
      sizeBytes: 1000,
    });
    await db.insert(attachments).values(photo("cheque_2026-12-05_1.jpg"));
    await expect(db.insert(attachments).values(photo("cheque_2026-12-05_1.png"))).rejects.toMatchObject({ cause: { code: "23505", constraint: "attachments_cheque_slot_unique" } });
    await expect(db.insert(attachments).values(photo("cheque_2026-12-05_2.png"))).resolves.toBeDefined();
  }, 60_000);

  it("keeps a return CRN separate and limits it to one even with different names", async () => {
    const { db } = await makeTestDb();
    const [cheque] = await db.insert(cheques).values({ fromParty: "Example Payer", amount: "100.00", chequeDate: "2026-12-05" }).returning({ id: cheques.id });
    const file = (ownerType: "cheque" | "cheque_return", fileName: string) => ({ ownerType, ownerId: cheque.id, storagePath: `${ownerType}/${cheque.id}/${crypto.randomUUID()}-${fileName}`, fileName, mimeType: "application/pdf", sizeBytes: 1000 });
    await db.insert(attachments).values(file("cheque_return", "cheque_return_crn.pdf"));
    await expect(db.insert(attachments).values(file("cheque_return", "other.png"))).rejects.toMatchObject({ cause: { code: "23505", constraint: "attachments_one_cheque_return_crn_idx" } });
    await expect(db.insert(attachments).values(file("cheque", "cheque_2026-12-05_1.jpg"))).resolves.toBeDefined();
  }, 60_000);
});
