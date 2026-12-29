import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Db } from "@/db/read";
import { cheques, warrantyCovers, warrantyItems } from "@/db/schema";
import { makeTestDb } from "@/test/pglite";

/** The cheques and warranties downloads (C463), from a throwaway database. Everything is made up (public repo). */
const h = vi.hoisted(() => ({ db: null as unknown as Db }));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({
  get db() {
    return h.db;
  },
}));

const { EXPORTS } = await import("./exports");

let close: () => Promise<unknown>;
beforeEach(async () => {
  const made = await makeTestDb();
  h.db = made.db;
  close = () => made.client.close();
});
afterEach(() => close());

const lines = (csv: string) => csv.trimEnd().split("\r\n");

describe("the downloads", () => {
  it("cheques: one line each, a blank one without amount or date", async () => {
    await h.db.insert(cheques).values([
      { fromParty: "TEST Sender", amount: "1000.00", bank: "TEST Bank", chequeDate: "2030-01-05", note: "=1+1" },
      { kind: "blank", fromParty: "TEST Holder" },
    ]);
    const [head, ...rows] = lines(await EXPORTS.cheques.build());
    expect(head).toBe("from,kind,amount,bank,cheque_date,status,deposited_on,completed_on,how_settled,note");
    expect(rows).toEqual(["TEST Sender,regular,1000.00,TEST Bank,2030-01-05,waiting,,,,'=1+1", "TEST Holder,blank,,,,waiting,,,,"]);
  });

  it("warranties: private ones too, and an item without a warranty keeps its line", async () => {
    const [fan] = await h.db.insert(warrantyItems).values([{ name: "TEST fan", brand: "TEST", purchasedOn: "2030-01-01", price: "50.00" }]).returning();
    await h.db.insert(warrantyItems).values({ name: "TEST lamp", visibility: "shared" });
    await h.db.insert(warrantyCovers).values({ itemId: fan.id, label: "Warranty", months: 12, endsOn: "2030-12-31" });
    const [head, ...rows] = lines(await EXPORTS.warranties.build());
    expect(head).toBe("item,room,brand,model,serial_number,bought_on,seller,seller_phone,price,warranty,months,ends_on,papers_kept,seen_by,status,notes");
    expect(rows).toEqual(["TEST fan,,TEST,,,2030-01-01,,,50.00,Warranty,12,2030-12-31,,private,active,", "TEST lamp,,,,,,,,,,,,,shared,active,"]);
  });
});
