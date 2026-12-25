import { afterEach, describe, expect, it, vi } from "vitest";
import { FULL_REFRESH, freshLoadScript, isFullRefresh } from "./fresh-load";

describe("a full refresh (C407)", () => {
  it("is told by what the browser asks for", () => {
    expect(isFullRefresh(new Headers({ "cache-control": "no-cache", pragma: "no-cache" }))).toBe(true);
    expect(isFullRefresh(new Headers({ "cache-control": "max-age=0" }))).toBe(false);
    expect(isFullRefresh(new Headers())).toBe(false);
  });
});

describe("the script that marks a fresh load", () => {
  afterEach(() => vi.unstubAllGlobals());
  const marked = (type: string, serverTiming: string[] = [], reduced = false) => {
    const setAttribute = vi.fn();
    vi.stubGlobal("performance", { getEntriesByType: () => [{ type, serverTiming: serverTiming.map((name) => ({ name })) }] });
    vi.stubGlobal("matchMedia", () => ({ matches: reduced }));
    vi.stubGlobal("document", { documentElement: { setAttribute } });
    new Function(freshLoadScript)();
    return setAttribute.mock.calls.length === 1;
  };
  it("marks opening the hub and a full refresh, and nothing else", () => {
    expect(marked("navigate")).toBe(true);
    expect(marked("reload", [FULL_REFRESH])).toBe(true);
    expect(marked("reload")).toBe(false);
    expect(marked("back_forward")).toBe(false);
    expect(marked("navigate", [], true)).toBe(false);
  });
});
