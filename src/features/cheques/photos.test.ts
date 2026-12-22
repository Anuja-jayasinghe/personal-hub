import { describe, expect, it } from "vitest";
import { chequePhotoName, MAX_CHEQUE_PHOTOS, photoSides } from "./photos";

describe("chequePhotoName", () => {
  it("is cheque_<date>_<n>, the first number free", () => {
    expect(chequePhotoName("2026-12-10", [], "jpg")).toBe("cheque_2026-12-10_1.jpg");
    expect(chequePhotoName("2026-12-10", ["cheque_2026-12-10_1.jpg"], "png")).toBe("cheque_2026-12-10_2.png");
  });

  it("refills a gap left by a deleted photo, whatever the extension, so two files never share a name", () => {
    expect(chequePhotoName("2026-12-10", ["cheque_2026-12-10_2.pdf"], "jpg")).toBe("cheque_2026-12-10_1.jpg");
    expect(chequePhotoName("2026-12-10", ["cheque_2026-12-10_1.heic", "cheque_2026-12-10_2.jpg"], "jpg")).toBe("cheque_2026-12-10_3.jpg");
  });

  it("is never taken from what the uploader called the file", () => {
    expect(chequePhotoName("2026-12-10", ["IMG_0001.jpg"], "jpg")).toBe("cheque_2026-12-10_1.jpg");
  });

  it("a cheque keeps a front and a back", () => expect(MAX_CHEQUE_PHOTOS).toBe(2));
});

describe("photoSides", () => {
  const at = (fileName: string, minute: number) => ({ fileName, createdAt: new Date(2026, 0, 1, 0, minute) });

  it("goes by the number in the name, so the back stays the back when the front is removed", () => {
    expect(photoSides([at("cheque_2026-12-10_2.jpg", 1)])).toEqual({ front: null, back: at("cheque_2026-12-10_2.jpg", 1) });
    expect(chequePhotoName("2026-12-10", ["cheque_2026-12-10_2.jpg"], "png", 1)).toBe("cheque_2026-12-10_1.png");
    expect(chequePhotoName("2026-12-10", [], "png", 2)).toBe("cheque_2026-12-10_2.png");
  });

  it("gives the second of two alike names the other side", () => {
    const first = at("cheque_2026-12-10_1.jpg", 1);
    const later = at("cheque_2026-12-12_1.jpg", 2);
    expect(photoSides([later, first])).toEqual({ front: first, back: later });
  });
});
