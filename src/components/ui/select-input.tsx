"use client";

import { useEffect, useRef, useState } from "react";
import { Select } from "@base-ui/react/select";
import { cn } from "cn";
import { ChevronDown } from "lucide-react";
import { RESTORED, fieldButton } from "@/components/ui/date-input";
import { listChoice, listExtra, listPopup } from "@/components/ui/list-popup";

type Props = {
  name: string;
  options: readonly { value: string; label: string }[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** The field may stay empty: it then shows "Pick one", and the list ends with "Clear". */
  optional?: boolean;
  className?: string;
};

/**
 * A field that picks one of a fixed set, with the hub's own list instead of the browser's (C449); use it instead of a
 * `<select>`. The browser's select is still there, unseen, holding the choice: forms, drafts and resets work as they
 * do for any other field. The button comes first, so a tap on the field's label opens the list.
 */
export function SelectInput({ name, options, value, defaultValue = "", onValueChange, optional = false, className }: Props) {
  const [picked, setPicked] = useState(defaultValue);
  const field = useRef<HTMLSelectElement>(null);
  const heard = useRef<string | null>(null);
  const now = value ?? picked;
  // As the browser does: a value that is not on the list falls back to the first choice.
  const shown = options.find((o) => o.value === now) ?? (optional ? null : options[0]);

  // The form can change the choice without a pick: a reset, or values put back after an error.
  useEffect(() => {
    const form = field.current?.form;
    if (!form) return;
    const read = () => setPicked(field.current?.value ?? "");
    const reset = () => setTimeout(read);
    form.addEventListener("reset", reset);
    form.addEventListener(RESTORED, read);
    return () => {
      form.removeEventListener("reset", reset);
      form.removeEventListener(RESTORED, read);
    };
  }, []);

  const pick = (next: string | null) => {
    const el = field.current;
    if (!el || next === null || el.value === next) return;
    // The way the browser would, so the form and React both hear about it.
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value")?.set?.call(el, next);
    el.dispatchEvent(new Event("input", { bubbles: true }));
    el.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const hear = (next: string) => {
    setPicked(next);
    if (next !== now) onValueChange?.(next);
  };

  return (
    <span className="relative block w-full min-w-0">
      <Select.Root value={shown?.value ?? ""} onValueChange={pick} modal={false}>
        <Select.Trigger className={cn(fieldButton, className)}>
          {shown ? <span className="truncate">{shown.label}</span> : <span className="opacity-55">Pick one</span>}
          <Select.Icon className="opacity-55 transition-transform duration-200 data-popup-open:rotate-180 motion-reduce:transition-none">
            <ChevronDown aria-hidden className="size-4 shrink-0" />
          </Select.Icon>
        </Select.Trigger>
        <Select.Portal>
          <Select.Positioner alignItemWithTrigger={false} sideOffset={6} align="start" collisionPadding={12} className="isolate z-50">
            <Select.Popup className={listPopup}>
              <Select.List className="outline-none">
                {options.map((o) => (
                  <Select.Item key={o.value} value={o.value} className={listChoice(o === shown)}>
                    <Select.ItemText>{o.label}</Select.ItemText>
                  </Select.Item>
                ))}
                {optional && shown ? (
                  <Select.Item value="" className={listExtra}>
                    <Select.ItemText>Clear</Select.ItemText>
                  </Select.Item>
                ) : null}
              </Select.List>
            </Select.Popup>
          </Select.Positioner>
        </Select.Portal>
      </Select.Root>
      <select
        ref={field}
        name={name}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full opacity-0"
        // A draft put back into the form says only "input"; a pick says both, and is told once.
        onInput={(e) => {
          heard.current = e.currentTarget.value;
          hear(e.currentTarget.value);
        }}
        onChange={(e) => {
          if (heard.current !== e.target.value) hear(e.target.value);
          heard.current = null;
        }}
      >
        {optional ? <option value="" /> : null}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </span>
  );
}
