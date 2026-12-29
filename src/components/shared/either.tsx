"use client";

import { useState } from "react";
import { GlidePill, useGlide } from "@/components/shared/glide";

type Options<T extends string> = readonly (readonly [T, string])[];

/** Two choices beside each other. Radios, so an unsaved draft remembers the choice (C370); the highlight glides (C473). */
export function Either<T extends string>({ name, legend, options, value, onChange, disabled }: { name: string; legend: string; options: Options<T>; value: T; onChange: (value: T) => void; disabled?: boolean }) {
  const row = useGlide<HTMLFieldSetElement>(value);
  return (
    <fieldset ref={row} disabled={disabled} className="isolate flex gap-1 rounded-2xl border bg-background p-1 disabled:opacity-50">
      <legend className="sr-only">{legend}</legend>
      {options.map(([option, label]) => (
        <label key={option} className="relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl text-center text-[0.8125rem] font-semibold text-muted-foreground transition-colors has-checked:text-background has-focus-visible:ring-2 has-focus-visible:ring-ring">
          <GlidePill id={option} on={value === option} />
          <input type="radio" name={name} value={option} checked={value === option} onChange={() => onChange(option)} className="sr-only" />
          {label}
        </label>
      ))}
    </fieldset>
  );
}

/** The same, where only the form it stands in needs the answer. Starts on the first choice. */
export function EitherField<T extends string>({ options, ...rest }: { name: string; legend: string; options: Options<T> }) {
  const [value, setValue] = useState(options[0][0]);
  return <Either {...rest} options={options} value={value} onChange={setValue} />;
}
