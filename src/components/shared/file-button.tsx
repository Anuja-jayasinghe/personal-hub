"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { FileText } from "lucide-react";

/**
 * Picking a file the way the boards draw it (Sp-phone, Sp-desk): one wide button instead of the browser's own
 * "Choose File" box, and the file's name once there is one. A real file input sits behind it, so the keyboard,
 * `required` and the form's own reading of the file work as usual.
 */
export function FileButton({
  label = "Take a photo or pick a file",
  inputRef,
  className = "",
  ...props
}: Omit<React.ComponentProps<"input">, "type" | "onChange" | "ref"> & { label?: string; inputRef?: RefObject<HTMLInputElement | null> }) {
  const own = useRef<HTMLInputElement>(null);
  const ref = inputRef ?? own;
  const [name, setName] = useState<string | null>(null);

  // An emptied form empties the button as well.
  useEffect(() => {
    const form = ref.current?.form;
    if (!form) return;
    const clear = () => setName(null);
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, [ref]);

  return (
    <label
      className={`relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[0.875rem] border border-input px-4 text-sm font-semibold text-foreground transition-colors hover:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring ${className}`}
    >
      <input {...props} ref={ref} type="file" className="sr-only" onChange={(e) => setName(e.target.files?.[0]?.name ?? null)} />
      {name ? (
        <>
          <FileText aria-hidden className="size-4 shrink-0 text-muted-foreground" />
          <span className="min-w-0 truncate">{name}</span>
          <span className="shrink-0 font-normal text-muted-foreground">Change</span>
        </>
      ) : (
        label
      )}
    </label>
  );
}
