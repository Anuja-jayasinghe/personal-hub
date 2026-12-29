"use client";

import { useLayoutEffect, useState } from "react";
import { RESTORED } from "@/components/ui/date-input";

/** The part of a form field this needs, so it can be tested without a browser. */
type Needed = { required?: boolean; value?: string; disabled?: boolean; validity?: Pick<ValidityState, "valueMissing"> };

/**
 * Whether a needed field is still empty. A field with something wrong in it does not count: then Save can be
 * pressed, and the field says what is wrong (C436). Asking the browser with `checkValidity()` would turn every
 * empty field red at once.
 */
export const anyMissing = (fields: ArrayLike<Needed>) =>
  Array.from(fields).some((f) => !f.disabled && (f.validity?.valueMissing || (f.required && typeof f.value === "string" && f.value.trim() === "")));

/** Everything after which a field may hold something else. A pick from a list happens outside the form, so the whole page is heard. */
const CHANGES = ["input", "change", "click", "keyup", "reset", RESTORED];

/** True once every needed (`required`) field of the button's form has something in it (C450). */
export function useFormFilled(button: HTMLButtonElement | null, active: boolean) {
  const [filled, setFilled] = useState(false);
  // Before the first paint, so a form that is already filled does not blink.
  useLayoutEffect(() => {
    const form = button?.form;
    if (!active || !form) return;
    const read = () => setFilled(!anyMissing(form.elements as unknown as ArrayLike<Needed>));
    let timer: ReturnType<typeof setTimeout> | undefined;
    // After React has drawn what the change brings.
    const soon = () => {
      clearTimeout(timer);
      timer = setTimeout(read);
    };
    read();
    // Other fields can take the place of these: another kind of paper, a date that is now needed.
    const fields = new MutationObserver(soon);
    fields.observe(form, { subtree: true, childList: true, attributeFilter: ["required", "disabled", "value"] });
    for (const name of CHANGES) document.addEventListener(name, soon, true);
    return () => {
      clearTimeout(timer);
      fields.disconnect();
      for (const name of CHANGES) document.removeEventListener(name, soon, true);
    };
  }, [button, active]);
  return !active || filled;
}
