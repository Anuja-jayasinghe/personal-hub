/** How the Vehicles list stands, by how many there are; its loading screen stands the same way. */

export type Density = "few" | "dense";
export const densityOf = (count: number): Density => (count >= 16 ? "dense" : "few");

/** Two rows that fill a large screen: two, three or four across (C433, C435). */
export const vehicleGrid = (count: number) =>
  [
    "vehicle-grid",
    count >= 16 ? "vehicle-grid--dense" : count >= 7 ? "vehicle-grid--balanced" : count > 1 ? "vehicle-grid--quad" : "",
    count === 5 || count === 6 ? "vehicle-grid--trio" : "",
    count > 2 && count < 16 ? "vehicle-grid--rows" : "",
  ]
    .filter(Boolean)
    .join(" ");

export const CARD = "flex h-full flex-col overflow-hidden rounded-[1.25rem] border bg-card text-card-foreground";
export const PICTURE = "vehicle-pic aspect-[16/10] w-full";
