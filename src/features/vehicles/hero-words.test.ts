import { describe, expect, it } from "vitest";
import { heroSubtitle } from "./hero-words";

const car = { make: "Toyota", model: "Premio", year: 2018 };

describe("heroSubtitle", () => {
  it("leaves out what the name already says", () => {
    expect(heroSubtitle({ nickname: "Toyota Premio", ...car })).toBe("2018");
    expect(heroSubtitle({ nickname: "premio  2018", ...car })).toBe("Toyota");
    expect(heroSubtitle({ nickname: "Toyota Premio 2018", ...car })).toBe("");
  });
  it("says all of it under another name, and only whole words count", () => {
    expect(heroSubtitle({ nickname: "Family car", ...car })).toBe("Toyota Premio 2018");
    expect(heroSubtitle({ nickname: "Premios", ...car })).toBe("Toyota Premio 2018");
    expect(heroSubtitle({ nickname: "Van", make: null, model: " ", year: null })).toBe("");
  });
});
