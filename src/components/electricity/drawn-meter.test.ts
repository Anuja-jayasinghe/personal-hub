import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DrawnMeter } from "./drawn-meter";

const draw = (live: boolean | null, left: number) =>
  renderToStaticMarkup(createElement(DrawnMeter, { name: "New Meter", used: 12000 - left, left, reading: 1054600, live, nearUnits: 10 }));

describe("the words under a meter (C403)", () => {
  it("says a near meter is resting when the house is on the other one, with its colour unchanged", () => {
    const resting = draw(false, 500);
    expect(resting).toContain("resting · 5 left</text>");
    expect(resting).toContain("5 left, resting. Latest");
    expect(resting).not.toContain("near the limit");
    const same = (html: string) => html.replace(/<text x="165" y="324".*?<\/text>/, "").replace(/aria-label="[^"]*"/, "").replace("IDLE · ", "");
    expect(same(resting)).toBe(same(draw(null, 500)).replace("IDLE · ", ""));
  });
  it("keeps the other words", () => {
    expect(draw(true, 500)).toContain("near the limit</text>");
    expect(draw(null, 500)).toContain("near the limit</text>");
    expect(draw(false, 5000)).toContain("room to go</text>");
    expect(draw(false, -500)).toContain("over the limit</text>");
  });
});

describe("the tenths wheel (C404)", () => {
  it("sits in a deep red frame at every stage, with no dot and no light wheel", () => {
    for (const left of [5000, 500, -500]) {
      const html = draw(true, left);
      expect(html.match(/#7A2226/g)).toHaveLength(1);
      expect(html).not.toContain("#D9D9D9");
      expect(html).not.toContain('r="1.8"');
    }
  });
});

describe("the meter's size (C405)", () => {
  it("grows from tablet width up only where it is asked to", () => {
    const meter = (large?: boolean) => renderToStaticMarkup(createElement(DrawnMeter, { name: "A", used: 100, left: 100, reading: 100, live: true, nearUnits: 10, large }));
    expect(meter(true)).toContain("md:max-w-[31rem]");
    expect(meter()).not.toContain("31rem");
  });
});
