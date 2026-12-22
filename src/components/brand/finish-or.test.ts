import { describe, expect, it, vi } from "vitest";
import { finishOr } from "./finish-or";

describe("finishing a sign in", () => {
  it("brings the form back and passes the error on when the last step fails", async () => {
    const undo = vi.fn();
    await expect(finishOr(() => Promise.reject(new Error("no session")), undo)).rejects.toThrow("no session");
    expect(undo).toHaveBeenCalledOnce();
  });

  it("leaves the form as it is when the step works", async () => {
    const undo = vi.fn();
    await finishOr(async () => {}, undo);
    expect(undo).not.toHaveBeenCalled();
  });
});
