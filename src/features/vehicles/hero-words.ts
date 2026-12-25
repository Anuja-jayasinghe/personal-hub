/**
 * The small line under a vehicle's name: make, model and year, without the ones its name already says (C442).
 * "Toyota Premio" gets "2018", "Family car" gets "Toyota Premio 2018".
 */
export function heroSubtitle(vehicle: { nickname: string; make: string | null; model: string | null; year: number | null }): string {
  const said = ` ${vehicle.nickname.toLowerCase().split(/\s+/).join(" ")} `;
  return [vehicle.make, vehicle.model, vehicle.year]
    .map((part) => String(part ?? "").trim())
    .filter((part) => part !== "" && !said.includes(` ${part.toLowerCase()} `))
    .join(" ");
}
