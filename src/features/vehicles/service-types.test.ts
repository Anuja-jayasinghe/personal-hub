import { describe, expect, it } from "vitest";
import { appConfig } from "@/config/app.config";
import { serviceNoticeWord } from "@/features/reminders/notice-words";
import { mergeRules } from "@/features/settings/rules";
import { isOilChangeType, latestPerType } from "./service-logic";
import { serviceTypeName, withTypeName } from "./service-types";

const row = (id: string, serviceDate: string, serviceType: string) => ({ id, vehicleId: "v1", serviceDate, serviceType, nextDueDate: null, createdAt: new Date(0) });

describe("a service type that was renamed (C448)", () => {
  it("is read under its new name however it was typed; any other type stays as it is", () => {
    expect(serviceTypeName("Oil change")).toBe("Engine oil change");
    expect(serviceTypeName(" oil   CHANGE ")).toBe("Engine oil change");
    expect(serviceTypeName("Gear oil change")).toBe("Gear oil change");
    expect(withTypeName(row("a", "2026-01-01", "Oil change")).serviceType).toBe("Engine oil change");
  });

  it("the old and the new name set the same date and replace each other", () => {
    for (const saved of ["Oil change", "Engine oil change"]) {
      const rules = mergeRules({ oilChangeTypes: [saved] });
      expect(rules.oilChangeTypes).toEqual(["Engine oil change"]);
      for (const type of ["Oil change", "engine oil change"]) expect(isOilChangeType(type, { oilChangeTypes: [saved] })).toBe(true);
    }
    expect(latestPerType([row("old", "2026-01-01", "Oil change"), row("new", "2026-06-01", "Engine oil change")]).map((r) => r.id)).toEqual(["new"]);
  });

  it("a notification names an old one by the new name", () => {
    expect(serviceNoticeWord("Oil change")).toBe("Engine oil change");
    expect(serviceNoticeWord("Maintenance")).toBe("Maintenance");
  });

  it("every new name is one of the types on offer", () => {
    for (const name of Object.values(appConfig.vehicles.renamedServiceTypes)) expect(appConfig.vehicles.serviceTypes).toContain(name);
  });
});
