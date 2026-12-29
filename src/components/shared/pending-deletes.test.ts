import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPendingDeletes, UNDO_WINDOW_MS } from "./pending-deletes";

describe("deletes that wait for Undo (C350)", () => {
  let hidden: ReadonlySet<string> = new Set();
  const make = () => createPendingDeletes((h) => (hidden = h));
  const ok = () => vi.fn(async () => {});

  beforeEach(() => {
    vi.useFakeTimers();
    hidden = new Set();
  });
  afterEach(() => vi.useRealTimers());

  it("hides at once and deletes only when six seconds have passed", async () => {
    const run = ok();
    make()("a", run, vi.fn());
    expect(hidden.has("a")).toBe(true);
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS - 1);
    expect(run).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(run).toHaveBeenCalledOnce();
    expect(hidden.has("a")).toBe(true);
  });

  it("Undo brings the record back and nothing is deleted", async () => {
    const run = ok();
    const undo = make()("a", run, vi.fn());
    undo();
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS * 2);
    expect(run).not.toHaveBeenCalled();
    expect(hidden.has("a")).toBe(false);
  });

  it("brings the record back and says so when the delete fails", async () => {
    const fail = vi.fn();
    make()("a", async () => Promise.reject(new Error("no")), fail);
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS);
    expect(hidden.has("a")).toBe(false);
    expect(fail).toHaveBeenCalledOnce();
  });

  it("keeps one timer when the same record is deleted twice", async () => {
    const first = ok();
    const second = ok();
    const schedule = make();
    schedule("a", first, vi.fn());
    const undo = schedule("a", second, vi.fn());
    undo();
    await vi.advanceTimersByTimeAsync(UNDO_WINDOW_MS * 2);
    expect(first).not.toHaveBeenCalled();
    expect(second).not.toHaveBeenCalled();
  });
});
