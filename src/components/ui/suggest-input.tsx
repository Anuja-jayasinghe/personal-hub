"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { Autocomplete } from "@base-ui/react/autocomplete";
import { ChevronDown } from "lucide-react";
import { Input } from "@/components/ui/input";

const COARSE = "(pointer: coarse)";
const watchTouch = (changed: () => void) => {
  const query = window.matchMedia(COARSE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
};

const row = "flex min-h-11 w-full cursor-pointer items-center rounded-xl px-3 text-left text-sm outline-none select-none";

type Props = {
  name: string;
  value: string;
  onValueChange: (value: string) => void;
  options: readonly string[];
  placeholder?: string;
  required?: boolean;
  maxLength?: number;
};

/**
 * A text field with a list to pick from, in the look of the hub's calendar (C447); use it instead of a `<datalist>`.
 * One tap shows every choice. Typing narrows them, and Enter takes the first. Any other words are fine too: on a
 * touch screen the keyboard stays away until "Type your own" is chosen.
 */
export function SuggestInput({ name, value, onValueChange, options, placeholder, required, maxLength }: Props) {
  const [open, setOpen] = useState(false);
  // Whether the words were typed since the list opened: until then it shows every choice, not only the picked one.
  const [narrowed, setNarrowed] = useState(false);
  const [own, setOwn] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const touch = useSyncExternalStore(watchTouch, () => window.matchMedia(COARSE).matches, () => false);
  const listOnly = touch && !own && (value === "" || options.includes(value));

  const typed = value.trim().toLowerCase();
  const shown = narrowed && typed ? options.filter((o) => o.toLowerCase().includes(typed)) : options;
  const showing = open && shown.length > 0;

  return (
    <Autocomplete.Root
      items={options}
      filteredItems={shown}
      value={value}
      autoHighlight
      openOnInputClick
      open={showing}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setNarrowed(false);
      }}
      onValueChange={(next, { reason }) => {
        // Escape closes; it never empties the field.
        if (reason === "escape-key") return;
        if (reason === "input-change") setNarrowed(true);
        onValueChange(next);
        // A pick is not typing: tell the form, which keeps drafts and clears its red message on "input".
        if (reason === "item-press") {
          setOwn(false);
          setTimeout(() => input.current?.dispatchEvent(new Event("input", { bubbles: true })));
        }
      }}
    >
      <span className="relative block">
        <Autocomplete.Input
          ref={input}
          name={name}
          required={required}
          maxLength={maxLength}
          placeholder={placeholder}
          inputMode={listOnly ? "none" : undefined}
          render={<Input className="pr-9 data-popup-open:border-foreground/60" />}
        />
        <ChevronDown aria-hidden className={`pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 opacity-55 transition-transform duration-200 motion-reduce:transition-none ${showing ? "rotate-180" : ""}`} />
      </span>
      <Autocomplete.Portal>
        <Autocomplete.Positioner sideOffset={6} align="start" collisionPadding={12} className="isolate z-50">
          <Autocomplete.Popup className="max-h-(--available-height) w-(--anchor-width) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-2xl border border-foreground/25 bg-popover p-1.5 text-popover-foreground shadow-lg outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            <Autocomplete.List className="outline-none">
              {(option: string) => (
                <Autocomplete.Item
                  key={option}
                  value={option}
                  className={`${row} ${option === value ? "bg-primary font-semibold text-primary-foreground data-highlighted:opacity-90" : "data-highlighted:bg-accent"}`}
                >
                  {option}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
            {listOnly ? (
              <button
                type="button"
                // The field keeps its focus until the tap is done; then a fresh focus brings the keyboard up.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  flushSync(() => {
                    setOwn(true);
                    setOpen(false);
                    onValueChange("");
                  });
                  input.current?.blur();
                  input.current?.focus();
                }}
                className={`${row} mt-1 rounded-t-none border-t border-border text-muted-foreground`}
              >
                Type your own…
              </button>
            ) : null}
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
