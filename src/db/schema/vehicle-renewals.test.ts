import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pg-proxy";
import { describe, expect, it } from "vitest";
import { vehicleRenewals } from "./vehicle-renewals";

describe("the renewal type column (C398)", () => {
  it("reads and writes the older saved spelling, and leaves other types alone", () => {
    const { type } = vehicleRenewals;
    expect(type.mapFromDriverValue("Revenue license")).toBe("Revenue licence");
    expect(type.mapToDriverValue("Revenue licence")).toBe("Revenue license");
    expect(type.mapFromDriverValue("Insurance")).toBe("Insurance");
    expect(type.mapToDriverValue("Insurance")).toBe("Insurance");
  });

  it("is still a text column, so no migration is needed", () => {
    expect(vehicleRenewals.type.getSQLType()).toBe("text");
  });

  it("translates a value compared in a query", () => {
    const db = drizzle(async () => ({ rows: [] }));
    const q = db.select({ id: vehicleRenewals.id }).from(vehicleRenewals).where(sql`${vehicleRenewals.type} = ${sql.param("Revenue licence", vehicleRenewals.type)}`).toSQL();
    expect(q.params).toEqual(["Revenue license"]);
  });
});
