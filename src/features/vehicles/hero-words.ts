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

/** The line above the name: "Car · Hybrid". */
export function heroEyebrow(vehicle: { fuelType: string | null; archivedAt: Date | null }, typeLabel: string | undefined): string {
  return [typeLabel, vehicle.fuelType, vehicle.archivedAt ? "archived" : null].filter(Boolean).join(" · ");
}

/** The details in the order the page lists them. */
export function vehicleFacts(vehicle: { registrationNumber: string | null; make: string | null; model: string | null; year: number | null; fuelType: string | null }, typeLabel: string | undefined): [term: string, value: string | null][] {
  return [
    ["Type", typeLabel ?? null],
    ["Registration", vehicle.registrationNumber],
    ["Make", vehicle.make],
    ["Model", vehicle.model],
    ["Year", vehicle.year === null ? null : String(vehicle.year)],
    ["Fuel", vehicle.fuelType],
  ];
}
