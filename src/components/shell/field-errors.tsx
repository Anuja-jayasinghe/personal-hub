"use client";

import { useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import { fieldErrorWords } from "./field-error-words";

type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
const isField = (el: EventTarget | null): el is Field => el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement;

/** Where the words go: under everything in the field's label, or in the box it stands in when it has no label. */
const placeOf = (el: Field) => el.closest<HTMLElement>("label") ?? el.parentElement;
const wordsFor = (el: Field) =>
  fieldErrorWords({ type: el.type, min: (el as HTMLInputElement).min, max: (el as HTMLInputElement).max, title: el.title, validationMessage: el.validationMessage, validity: el.validity }, formatDate);

function clear(el: Field) {
  if (!el.hasAttribute("data-wrong")) return;
  el.removeAttribute("data-wrong");
  el.removeAttribute("aria-invalid");
  placeOf(el)?.removeAttribute("data-wrong-words");
}

/**
 * The hub's own messages in place of the browser's bubbles, for every form (C436): the field turns red with the
 * words under it, and both go as soon as it is right. The words are an attribute that the style sheet writes out
 * (`[data-wrong-words]` in globals.css), so no form has to know about it and React's own elements are left alone.
 */
export function FieldErrors() {
  const [spoken, setSpoken] = useState("");

  useEffect(() => {
    let first: Field | null = null;
    const onInvalid = (e: Event) => {
      const el = e.target;
      // Clerk's own forms have their own messages.
      if (!isField(el) || el.closest("[class*='cl-']")) return;
      e.preventDefault();
      clear(el);
      void el.offsetWidth; // starts the nudge again on a second try
      el.setAttribute("data-wrong", "");
      el.setAttribute("aria-invalid", "true");
      placeOf(el)?.setAttribute("data-wrong-words", wordsFor(el));
      if (first) return;
      first = el;
      // The browser reports every wrong field in one go: then to the first of them, as it would have done.
      setTimeout(() => {
        const at = first;
        first = null;
        if (!at?.isConnected) return;
        const seen = at.type === "date" ? at.parentElement?.querySelector<HTMLElement>("button") : at;
        (seen ?? at).focus({ preventScroll: true });
        placeOf(at)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        const name = at.getAttribute("aria-label") ?? placeOf(at)?.querySelector("span")?.textContent ?? "";
        setSpoken(`${name}: ${wordsFor(at)}`);
      });
    };
    const onChange = (e: Event) => {
      const el = e.target;
      if (!isField(el) || !el.hasAttribute("data-wrong")) return;
      if (el.validity.valid) {
        clear(el);
        setSpoken("");
      } else placeOf(el)?.setAttribute("data-wrong-words", wordsFor(el));
    };
    const onReset = (e: Event) => {
      for (const el of (e.target as HTMLFormElement).elements) if (isField(el)) clear(el);
    };
    document.addEventListener("invalid", onInvalid, true);
    document.addEventListener("input", onChange, true);
    document.addEventListener("change", onChange, true);
    document.addEventListener("reset", onReset, true);
    return () => {
      document.removeEventListener("invalid", onInvalid, true);
      document.removeEventListener("input", onChange, true);
      document.removeEventListener("change", onChange, true);
      document.removeEventListener("reset", onReset, true);
    };
  }, []);

  return (
    <span role="alert" className="sr-only">
      {spoken}
    </span>
  );
}
