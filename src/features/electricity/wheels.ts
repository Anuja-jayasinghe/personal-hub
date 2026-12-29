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

/** Up to this many steps of the last wheel, every turn is played. */
const TRUE_STEPS = 100;

/**
 * The wheels on their way from one value to a higher one (C186): give it how far along it is (0 to 1) and it
 * returns each wheel's position, the units wheel first. A short way is counted out in full; on a long one each
 * wheel rolls forward with at most two extra turns. Either way it lands exactly on the value.
 */
export function rollWheels(from: number, to: number, wheels: number): (along: number) => number[] {
  const end = wheelPositions(to, wheels);
  const steps = to - from;
  if (steps <= 0) return () => end;
  if (steps <= TRUE_STEPS) return (along) => (along >= 1 ? end : wheelPositions(from + steps * along, wheels));
  const start = wheelPositions(from, wheels);
  const travel = end.map((target, k) => {
    const turns = Math.min(2, Math.floor(steps / 10 ** k / 10));
    return { by: ((((target - start[k]) % 10) + 10) % 10) + 10 * turns, spins: turns > 0 };
  });
  return (along) =>
    along >= 1
      ? end
      : start.map((p, k) => {
          const moved = travel[k].by * along;
          const whole = Math.floor(moved);
          // A slow wheel rests on each digit and clicks over to the next, as a real counter does.
          return (p + (travel[k].spins ? moved : whole + Math.max(0, (moved - whole - 0.65) / 0.35))) % 10;
        });
}

export type MeterStage = "cool" | "near" | "over";

/** Heat starts only at `nearUnits` or fewer left (10 unless changed in Settings). Both in hundredths. */
export function meterStage(left: number | null, nearUnits: number): MeterStage {
  if (left === null) return "cool";
  if (left < 0) return "over";
  return left <= nearUnits * 100 ? "near" : "cool";
}
