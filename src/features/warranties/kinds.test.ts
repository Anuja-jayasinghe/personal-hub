import { describe, expect, it } from "vitest";
import { ART, DEFS } from "@/components/warranties/item-art";
import { KIND_LABEL, kindFromName, KINDS, kindsLike, pictureOf, savedKind } from "./kinds";

describe("the drawing an item gets from its name (C460)", () => {
  it.each([
    ["Wireless mouse", "mouse"],
    ["Logitech MX Keys keyboard", "keyboard"],
    ["KEYBOARD", "keyboard"],
    ["Headphones", "headphones"],
    ["Rice cooker", "ricecooker"],
    ["Gas cooker", "cooker"],
    ["Microwave oven", "microwave"],
    ["Ceiling fan", "ceilingfan"],
    ["Stand fan (bedroom)", "fan"],
    ["Inverter AC", "ac"],
    ["A/C", "ac"],
    ["Hair-dryer", "hairdryer"],
    ["Wi-Fi router", "router"],
    ["Laptop battery", "ups"],
  ])("%s", (name, kind) => expect(kindFromName(name)).toBe(kind));

  it("finds whole words only, and nothing in a name that says nothing", () => {
    expect(["Fantasy set", "Tabletop", "Race bike", "Bedside table", ""].map(kindFromName)).toEqual([null, null, null, null, null]);
  });

  it("does not draw the thing when the name is about what goes with it", () => {
    expect(["Laptop charger", "TV stand", "Mouse pad", "Phone case"].map((n) => pictureOf("other", n))).toEqual(["other", "other", "other", "other"]);
  });

  it("is found from every kind's own label", () => {
    for (const kind of KINDS) if (kind !== "other") expect([kind, kindFromName(KIND_LABEL[kind])]).toEqual([kind, kind]);
  });
});

describe("which drawing is shown and saved", () => {
  it("goes by the name for what was saved before, and keeps a drawing that was picked", () => {
    expect([pictureOf("other", "Mouse"), pictureOf(null, "Mouse"), pictureOf("Appliance", "Mouse"), pictureOf("tv", "Mouse"), pictureOf("other", "Vase")]).toEqual(["mouse", "mouse", "mouse", "tv", "other"]);
  });

  it("goes on following the name while the pick is the one the name gives", () => {
    expect([savedKind("mouse", "Mouse"), savedKind("fan", "Mouse"), savedKind("other", "Vase")]).toEqual(["other", "fan", "other"]);
  });

  it("can be told not to draw what the name suggests", () => {
    expect(savedKind("other", "Mouse")).toBe("plain");
    expect(pictureOf("plain", "Mouse")).toBe("other");
  });

  it("offers a drawing first with others like it, and none twice", () => {
    for (const kind of KINDS) {
      const row = kindsLike(kind, 6);
      expect([row[0], new Set(row).size]).toEqual([kind, row.length]);
    }
  });
});

describe("the drawings", () => {
  it.each(KINDS)("%s is drawn, with gradients that exist and room for the film", (kind) => {
    const art = ART[kind];
    for (const [, id] of (art.draw + art.ground).matchAll(/url\(#([\w-]+)\)/g)) expect(DEFS).toContain(`id="${id}"`);
    const [x, y, w, h, corner, angle] = art.face;
    expect(x >= 0 && y >= 0 && x + w <= 200 && y + h <= 150).toBe(true);
    expect(corner * 2).toBeLessThanOrEqual(Math.min(w, h));
    expect(Number.isFinite(angle)).toBe(true);
  });
});
