import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const css = readFileSync(join(process.cwd(), "src/app/(app)/vehicles/vehicle-grid.css"), "utf8");

test("vehicle cards stay large for a small fleet, then compact when more are added", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const cards = (count: number) => Array.from({ length: count }, (_, i) => `<li><div class="cover">Vehicle ${i + 1}</div></li>`).join("");
  await page.setContent(`<style>
    * { box-sizing: border-box; }
    body { margin: 0; font: 16px sans-serif; }
    .wrap { width: 1280px; }
    .cover { aspect-ratio: 16 / 10; }
    ${css}
  </style><main class="wrap"><ul id="cards" class="vehicle-grid vehicle-grid--few">${cards(6)}</ul></main>`);

  const sizes = () => page.locator("#cards > li").evaluateAll((items) => items.map((item) => {
    const { x, y, width } = item.getBoundingClientRect();
    const cover = item.querySelector(".cover")!.getBoundingClientRect();
    return { x, y, width, ratio: cover.width / cover.height };
  }));
  const smallFleet = await sizes();
  expect(new Set(smallFleet.map((card) => card.y)).size).toBeGreaterThan(1);
  expect(smallFleet.every((card) => card.width >= 300 && card.width <= 420)).toBe(true);
  expect(smallFleet.every((card) => Math.abs(card.ratio - 1.6) < 0.01)).toBe(true);

  await page.locator("#cards").evaluate((list, html) => {
    list.setAttribute("class", "vehicle-grid vehicle-grid--quad");
    list.innerHTML = html;
  }, cards(4));
  const fourVehicleLayout = await sizes();
  expect(new Set(fourVehicleLayout.map((card) => card.y)).size).toBe(2);
  expect(fourVehicleLayout.every((card) => card.width > 500)).toBe(true);

  // Six: three across on a large screen, two on a smaller one (C433).
  await page.locator("#cards").evaluate((list, html) => {
    list.setAttribute("class", "vehicle-grid vehicle-grid--quad vehicle-grid--trio");
    list.innerHTML = html;
  }, cards(6));
  expect(new Set((await sizes()).map((card) => card.x)).size).toBe(2);
  await page.setViewportSize({ width: 1800, height: 950 });
  expect(new Set((await sizes()).map((card) => card.x)).size).toBe(3);
  await page.setViewportSize({ width: 1440, height: 900 });

  await page.locator("#cards").evaluate((list, html) => {
    list.setAttribute("class", "vehicle-grid vehicle-grid--balanced");
    list.innerHTML = html;
  }, cards(10));
  const largerFleet = await sizes();
  expect(largerFleet).toHaveLength(10);
  expect(largerFleet[0].width).toBeLessThan(smallFleet[0].width);
  expect(largerFleet.every((card) => Math.abs(card.ratio - 1.6) < 0.01)).toBe(true);
  // Four across on a large screen (C435).
  await page.setViewportSize({ width: 1800, height: 950 });
  expect(new Set((await sizes()).map((card) => card.x)).size).toBe(4);
});
