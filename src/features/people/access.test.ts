import { describe, expect, it } from "vitest";
import { accessFromGrants, allows, areaOfFile, areaOfOwner, navItemVisible, needOfFile, visibleAreas, type Access, type Area } from "./access";

const reader: Access = accessFromGrants([
  { area: "electricity_readings", level: "add" },
  { area: "bills", level: "see" },
  { area: "nonsense", level: "edit" },
  { area: "vehicles", level: "owner" },
]);

describe("allows", () => {
  it("lets owners do everything", () => {
    expect(allows({ owner: true }, "electricity_bills", "edit")).toBe(true);
  });
  it("recognizes legacy Add grants as Edit, and Hidden allows nothing", () => {
    expect(allows(reader, "electricity_readings", "see")).toBe(true);
    expect(allows(reader, "electricity_readings", "edit")).toBe(true);
    expect(allows(reader, "bills", "edit")).toBe(false);
    expect(allows(reader, "electricity_bills", "see")).toBe(false);
  });
  it("ignores unknown sections and levels", () => {
    expect(allows(reader, "vehicles", "see")).toBe(false);
    expect(visibleAreas(reader)).toEqual(["electricity_readings", "bills"]);
  });
});

describe("areaOfOwner", () => {
  it("puts attached files in the section of their record", () => {
    expect(areaOfOwner("vehicle")).toBe("vehicles");
    expect(areaOfOwner("bill_payment")).toBe("bills");
    expect(areaOfOwner("meter")).toBe("electricity_readings");
    expect(areaOfOwner(null)).toBe("owner");
    expect(areaOfOwner("note")).toBe("owner");
  });
});

describe("areaOfFile", () => {
  it("puts a vehicle's files and a renewal's papers in Vehicle documents, and only the cover photo in Vehicles", () => {
    expect(areaOfFile("vehicle")).toBe("vehicle_documents");
    expect(areaOfFile("vehicle_renewal")).toBe("vehicle_documents");
    expect(areaOfFile("vehicle", true)).toBe("vehicles");
  });

  it("follows the record for every other file", () => {
    expect(areaOfFile("bill_payment")).toBe("bills");
    expect(areaOfFile("meter")).toBe("electricity_readings");
    expect(areaOfFile("task")).toBe("owner");
    expect(areaOfFile(null)).toBe("owner");
  });

  it("does not let Vehicles alone add or delete vehicle papers", () => {
    const vehiclesOnly = accessFromGrants([{ area: "vehicles", level: "edit" }]);
    for (const ownerType of ["vehicle", "vehicle_renewal", "vehicle_service"] as const) {
      expect(allows(vehiclesOnly, areaOfFile(ownerType) as Area, "edit")).toBe(false);
    }
    expect(allows(vehiclesOnly, areaOfFile("vehicle", true) as Area, "edit")).toBe(true);
  });

  it("a service's invoice follows Vehicle documents for reading and editing, like a renewal's file (V.1a)", () => {
    expect(areaOfFile("vehicle_service")).toBe("vehicle_documents");
    expect(areaOfOwner("vehicle_service")).toBe("vehicles"); 
    const levels = ["see", "edit"] as const;
    for (const granted of levels) {
      const person = accessFromGrants([{ area: "vehicle_documents", level: granted }]);
      for (const needed of levels) {
        expect(allows(person, areaOfFile("vehicle_service") as Area, needed)).toBe(allows(person, areaOfFile("vehicle_renewal") as Area, needed));
      }
    }
    // Seeing the service records (Vehicles) does not open its invoice.
    const vehiclesOnly = accessFromGrants([{ area: "vehicles", level: "edit" }]);
    expect(allows(vehiclesOnly, areaOfFile("vehicle_service") as Area, "see")).toBe(false);
    expect(allows({ owner: true }, areaOfFile("vehicle_service") as Area, "edit")).toBe(true);
  });
});

describe("navItemVisible", () => {
  it("shows Home and More always, Settings to owners, and parts by their sections", () => {
    expect(navItemVisible(reader, "home")).toBe(true);
    expect(navItemVisible(reader, "settings")).toBe(false);
    expect(navItemVisible({ owner: true }, "settings")).toBe(true);
    expect(navItemVisible(reader, "electricity")).toBe(true);
    expect(navItemVisible(reader, "bills")).toBe(true);
    expect(navItemVisible(reader, "vehicles")).toBe(false);
  });
});

describe("Tasks and notes are gone (C303 to C305, C367)", () => {
  it("ignores a stored Tasks & notes permission", () => {
    const stored = accessFromGrants([{ area: "tasks_notes", level: "edit" }]);
    expect(visibleAreas(stored)).toEqual(["electricity_readings"]);
  });

  it("leaves the files of old tasks and notes to the owners, never to another section", () => {
    for (const ownerType of ["task", "note", null] as const) {
      for (const level of ["see", "edit"] as const) expect(needOfFile(ownerType, level)).toBe("owner");
    }
  });
});

describe("electricity is everyone's (C188, C210)", () => {
  it("lets every person take readings, even with no grant or a Read only one", () => {
    for (const rows of [[], [{ area: "electricity_readings", level: "see" }]]) expect(allows(accessFromGrants(rows), "electricity_readings", "edit")).toBe(true);
  });

  it("does not give electricity bills with it (C247)", () => expect(allows(accessFromGrants([]), "electricity_bills", "see")).toBe(false));
});
