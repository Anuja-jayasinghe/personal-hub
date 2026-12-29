"use client";

import { useCallback } from "react";
import { draftChanges, draftKey, takeDraft, type Draft } from "./sheet-draft";

const drafts = new Map<string, Draft>();

type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;

const fieldsOf = (form: HTMLFormElement) => Array.from(form.elements).filter((el): el is Control => "name" in el && "value" in el) as HTMLInputElement[];

/** Sets a value the way typing would, so a field whose value React holds hears about it. */
function put(el: HTMLInputElement, value: string | boolean) {
  if (typeof value === "boolean") {
    // A radio cannot be clicked off: ticking its neighbour does that.
    if (el.checked !== value && (value || el.type === "checkbox")) el.click();
    return;
  }
  const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")?.set;
  set?.call(el, value);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** A ref for the element around a sheet's forms: remembers what is typed and puts it back on reopening. */
export function useSheetDraft(crumb: string, title: string) {
  return useCallback(
    (root: HTMLDivElement | null) => {
      if (!root) return;
      const keyOf = (form: HTMLFormElement) => draftKey(crumb, title, fieldsOf(form));
      root.querySelectorAll("form").forEach((form) => {
        const draft = drafts.get(keyOf(form));
        if (draft) for (const [el, value] of draftChanges(fieldsOf(form), draft)) put(el, value);
      });
      const remember = (e: Event) => {
        const form = (e.target as Control).form;
        if (form) drafts.set(keyOf(form), takeDraft(fieldsOf(form)));
      };
      const forget = (e: Event) => drafts.delete(keyOf(e.target as HTMLFormElement));
      root.addEventListener("input", remember);
      root.addEventListener("change", remember);
      root.addEventListener("submit", forget);
      return () => {
        root.removeEventListener("input", remember);
        root.removeEventListener("change", remember);
        root.removeEventListener("submit", forget);
      };
    },
    [crumb, title],
  );
}
