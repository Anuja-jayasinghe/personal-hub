/** Five whole digits, as on the meter's own dial (C212). */
export const DIGITS = 5;

/**
 * The five windows of a reading: what is typed is white, the last reading waits dim behind it (C417). The first `given`
 * digits are the hub's own and stand without a box, so only the boxed ones ask to be typed (C478). A meter that takes
 * its last reading again shows it brighter than a guide and quieter than a typed one (C477).
 */
export function DigitWindows({ entry, before, given = 0, carried = false }: { entry: string; before: string | null; given?: number; carried?: boolean }) {
  const whole = entry.length === DIGITS;
  const shown = whole || !given ? entry : (before ?? "").slice(0, given) + entry;
  return (
    <span aria-hidden className="grid grid-cols-5 gap-1.5 self-center @3xl:gap-2.5 @3xl:self-stretch">
      {Array.from({ length: DIGITS }, (_, i) => {
        const own = i < given;
        const box = own ? "border-transparent" : `bg-[#161616] border-input ${i === shown.length ? "group-has-[input:focus]:border-foreground/70" : ""}`;
        const ink = whole || (i < shown.length && !own) ? "text-foreground" : `transition-colors duration-300 motion-reduce:transition-none ${carried || own ? "text-[#A6A6A6]" : "text-[#5C5C5C]"}`;
        return (
          <span
            key={i}
            className={`flex h-[4.25rem] w-[min(3.375rem,15cqw)] items-center justify-center rounded-[0.625rem] border font-mono text-[2.125rem] leading-none font-medium @lg:w-[min(3.25rem,7.2cqw)] @3xl:h-[7rem] @3xl:w-auto @3xl:rounded-2xl @3xl:text-[3.5rem] ${box} ${ink}`}
          >
            {shown[i] ?? before?.[i] ?? ""}
          </span>
        );
      })}
    </span>
  );
}

/** "2 more digits", counted to three or to all five, whichever is being typed. */
export function digitsLeft(typed: number, given: number) {
  const left = (given && typed <= DIGITS - given ? DIGITS - given : DIGITS) - typed;
  return `${left} more ${left === 1 ? "digit" : "digits"}`;
}

/** Keeps the unseen cursor of a digits field at the end, wherever the box was tapped. */
export function cursorAtEnd(el: HTMLInputElement) {
  if (el.selectionStart === el.selectionEnd && el.selectionEnd !== el.value.length) el.setSelectionRange(el.value.length, el.value.length);
}
