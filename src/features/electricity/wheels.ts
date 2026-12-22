/** How a mechanical counter stands (C213, C225): pure, for the drawn meter. */

/**
 * The position (0 to 9.99) of each wheel for `value`, the units wheel first. As on a real counter, a
 * higher wheel moves only while every wheel to its right is going from 9 round to 0.
 */
export function wheelPositions(value: number, wheels: number): number[] {
  const v = Math.max(0, value);
  return Array.from({ length: wheels }, (_, k) => {
    const base = 10 ** k;
    const whole = Math.floor(v / base);
    const carry = k === 0 ? v - Math.floor(v) : Math.max(0, v - whole * base - (base - 1));
    return ((whole % 10) + carry) % 10;
  });
}

export type MeterStage = "cool" | "near" | "over";

/** Heat starts only at `nearUnits` or fewer left (10 unless changed in Settings). Both in hundredths. */
export function meterStage(left: number | null, nearUnits: number): MeterStage {
  if (left === null) return "cool";
  if (left < 0) return "over";
  return left <= nearUnits * 100 ? "near" : "cool";
}
