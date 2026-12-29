"use client";

import { useEffect, useRef, useState, type ComponentProps, type KeyboardEvent, type ReactNode } from "react";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "cn";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { addDays, addMonths, addMonthsToDate, dayMonth, isValidDate, monthGrid, monthOf } from "@/lib/dates";
import { todayInAppTz } from "@/lib/format";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const monthName = (month: string) => `${MONTHS[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}`;
const inWords = (ymd: string) => `${Number(ymd.slice(8))} ${monthName(monthOf(ymd))}`;

/** Sent to a form after its fields were put back without typing (`useKeepValuesOnError`), so a date shows the right day. */
export const RESTORED = "hub:restored";

/** A field that is a button opening something: the calendar, or a list (`SelectInput`). */
export const fieldButton =
  "flex h-11 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-input bg-transparent px-2.5 py-1 text-left text-base whitespace-nowrap tabular-nums transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 data-popup-open:border-foreground/60 md:text-sm dark:bg-input/30";

const step = "grid size-11 place-items-center rounded-lg text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25 md:size-9";
const word = "h-11 rounded-lg px-3 text-[0.8125rem] font-medium text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-25 md:h-9";
const arrives = "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200 motion-safe:ease-out";

/** The hub's calendar (C416): a month of days, and by its title a year of months. */
function Calendar({ value, min, max, onPick, onClear }: { value: string; min?: string; max?: string; onPick: (ymd: string) => void; onClear?: () => void }) {
  const [today] = useState(todayInAppTz);
  const allowed = (ymd: string) => (!min || ymd >= min) && (!max || ymd <= max);
  const [cursor, setCursor] = useState(() => {
    if (isValidDate(value)) return value;
    return min && today < min ? min : max && today > max ? max : today;
  });
  const [months, setMonths] = useState(false);
  const [from, setFrom] = useState<"left" | "right" | null>(null);
  const grid = useRef<HTMLDivElement>(null);
  const byKey = useRef(false);
  const month = monthOf(cursor);
  const year = month.slice(0, 4);

  useEffect(() => {
    if (!byKey.current) return;
    byKey.current = false;
    grid.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [cursor, months]);

  const goTo = (ymd: string) => {
    if (monthOf(ymd) !== month) setFrom(ymd > cursor ? "right" : "left");
    setCursor(ymd);
  };
  const by = months ? 12 : 1;
  const monthOpen = (m: string) => (!min || m >= monthOf(min)) && (!max || m <= monthOf(max));
  const stepOpen = (n: number) => {
    const to = addMonths(month, n * by);
    if (!months) return monthOpen(to);
    return n < 0 ? !min || to.slice(0, 4) >= min.slice(0, 4) : !max || to.slice(0, 4) <= max.slice(0, 4);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    const weekday = monthGrid(month).indexOf(cursor) % 7;
    const to: Record<string, () => string> = months
      ? {
          ArrowLeft: () => addMonthsToDate(cursor, -1),
          ArrowRight: () => addMonthsToDate(cursor, 1),
          ArrowUp: () => addMonthsToDate(cursor, -3),
          ArrowDown: () => addMonthsToDate(cursor, 3),
          PageUp: () => addMonthsToDate(cursor, -12),
          PageDown: () => addMonthsToDate(cursor, 12),
        }
      : {
          ArrowLeft: () => addDays(cursor, -1),
          ArrowRight: () => addDays(cursor, 1),
          ArrowUp: () => addDays(cursor, -7),
          ArrowDown: () => addDays(cursor, 7),
          Home: () => addDays(cursor, -weekday),
          End: () => addDays(cursor, 6 - weekday),
          PageUp: () => addMonthsToDate(cursor, e.shiftKey ? -12 : -1),
          PageDown: () => addMonthsToDate(cursor, e.shiftKey ? 12 : 1),
        };
    if (!to[e.key]) return;
    e.preventDefault();
    const day = to[e.key]();
    const next = min && day < min ? min : max && day > max ? max : day;
    if (next === cursor) return;
    byKey.current = true;
    goTo(next);
  };

  const slides = from === "right" ? "motion-safe:slide-in-from-right-3" : from === "left" ? "motion-safe:slide-in-from-left-3" : "";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <button type="button" aria-expanded={months} aria-label={`${months ? year : monthName(month)}. ${months ? "Back to the days" : "Choose a month"}`} onClick={() => { setFrom(null); setMonths(!months); }} className="flex h-11 items-center gap-1.5 rounded-lg px-3 text-[0.9375rem] font-semibold outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring md:h-9">
          {months ? year : monthName(month)}
          <ChevronDown aria-hidden className={`size-4 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none ${months ? "rotate-180" : ""}`} strokeWidth={2.4} />
        </button>
        <span className="flex">
          <button type="button" aria-label={months ? "Year before" : "Month before"} disabled={!stepOpen(-1)} onClick={() => goTo(addMonthsToDate(cursor, -by))} className={step}>
            <ChevronLeft aria-hidden className="size-4" strokeWidth={2.4} />
          </button>
          <button type="button" aria-label={months ? "Year after" : "Month after"} disabled={!stepOpen(1)} onClick={() => goTo(addMonthsToDate(cursor, by))} className={step}>
            <ChevronRight aria-hidden className="size-4" strokeWidth={2.4} />
          </button>
        </span>
      </div>
      <div ref={grid} onKeyDown={onKeyDown} className="h-[18rem] overflow-hidden md:h-[15rem]">
        {months ? (
          <div key={year} role="group" aria-label={year} className={cn("grid h-full grid-cols-3 grid-rows-4 gap-1", arrives, slides)}>
            {MONTHS.map((name, i) => {
              const m = `${year}-${String(i + 1).padStart(2, "0")}`;
              const picked = value !== "" && m === monthOf(value);
              return (
                <button
                  key={m}
                  type="button"
                  aria-label={monthName(m)}
                  aria-current={m === monthOf(today) ? "date" : undefined}
                  disabled={!monthOpen(m)}
                  tabIndex={m === month ? 0 : -1}
                  onClick={() => {
                    byKey.current = true;
                    setFrom(null);
                    setCursor(addMonthsToDate(cursor, i + 1 - Number(month.slice(5))));
                    setMonths(false);
                  }}
                  className={cn("relative rounded-xl text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-25", picked ? "bg-primary font-semibold text-primary-foreground" : "enabled:hover:bg-accent")}
                >
                  {name.slice(0, 3)}
                  {m === monthOf(today) ? <Dot className="bottom-3 md:bottom-2" /> : null}
                </button>
              );
            })}
          </div>
        ) : (
          <div role="grid" aria-label={monthName(month)} className="flex h-full flex-col">
            <div role="row" className="grid h-6 shrink-0 grid-cols-7 items-center text-center font-mono text-[0.6875rem] text-muted-foreground">
              {WEEKDAYS.map((d) => (
                <span key={d} role="columnheader" aria-label={d}>
                  {d[0]}
                </span>
              ))}
            </div>
            <div key={month} role="rowgroup" className={cn("grid flex-1 grid-rows-6", arrives, slides)}>
              {Array.from({ length: 6 }, (_, week) => (
                <div key={week} role="row" className="grid grid-cols-7">
                  {monthGrid(month)
                    .slice(week * 7, week * 7 + 7)
                    .map((d) => {
                      const picked = d === value;
                      const off = !allowed(d);
                      return (
                        <button
                          key={d}
                          type="button"
                          role="gridcell"
                          aria-label={inWords(d)}
                          aria-selected={picked}
                          aria-current={d === today ? "date" : undefined}
                          disabled={off}
                          tabIndex={d === cursor ? 0 : -1}
                          onClick={() => onPick(d)}
                          className={cn(
                            "relative mx-auto grid h-full w-full max-w-11 place-items-center rounded-xl font-mono text-[0.8125rem] tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring",
                            picked ? "bg-primary font-semibold text-primary-foreground" : "enabled:hover:bg-accent",
                            off ? "opacity-25" : !picked && monthOf(d) !== month ? "text-muted-foreground/60" : "",
                          )}
                        >
                          {Number(d.slice(8))}
                          {d === today ? <Dot /> : null}
                        </button>
                      );
                    })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="flex justify-between border-t border-border pt-1">
        {onClear ? (
          <button type="button" onClick={onClear} disabled={!value} className={word}>
            Clear
          </button>
        ) : (
          <span />
        )}
        <button type="button" onClick={() => onPick(today)} disabled={!allowed(today)} className={cn(word, "text-foreground")}>
          Today
        </button>
      </div>
    </div>
  );
}

/** Marks today. */
const Dot = ({ className }: { className?: string }) => <span aria-hidden className={cn("absolute bottom-1 left-1/2 size-1 -translate-x-1/2 rounded-full bg-current", className)} />;

type Props = Omit<ComponentProps<"input">, "type" | "value" | "defaultValue" | "min" | "max" | "ref"> & {
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  /** Words in place of the plain date, for a date that sits in a line of text; the field then has no icon. */
  words?: ReactNode;
};

/**
 * A date field that opens the hub's own calendar instead of the browser's (C416). `<Input type="date">` gives this one,
 * so use that. The browser's date field is still there, unseen, holding the day: forms, limits, "required", drafts and
 * resets work as they do for any other field. The button comes first, so a tap on the field's label opens the calendar.
 */
export function DateInput({ value, defaultValue, min, max, words, id, className, onChange, disabled, required, "aria-label": ariaLabel, "aria-invalid": ariaInvalid, ...props }: Props) {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState(defaultValue ?? "");
  const [missing, setMissing] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const shown = value ?? typed;

  // The form can change the day without typing: a reset, or values put back after an error.
  useEffect(() => {
    const form = input.current?.form;
    if (!form) return;
    const read = () => setTyped(input.current?.value ?? "");
    const reset = () => setTimeout(read);
    form.addEventListener("reset", reset);
    form.addEventListener(RESTORED, read);
    return () => {
      form.removeEventListener("reset", reset);
      form.removeEventListener(RESTORED, read);
    };
  }, []);

  const pick = (day: string) => {
    const el = input.current;
    if (el && el.value !== day) {
      // The way typing would, so the form and React both hear about it.
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(el, day);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }
    setOpen(false);
  };

  return (
    <span className={cn("relative block min-w-0", words === undefined && "w-full", className?.split(" ").filter((c) => c.startsWith("max-w-")))}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          id={id}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel ? `${ariaLabel}: ${shown ? inWords(shown) : "no date"}` : undefined}
          aria-invalid={missing || ariaInvalid || undefined}
          className={cn(
            words === undefined && fieldButton,
            className,
          )}
        >
          {words ?? (
            <>
              {isValidDate(shown) ? `${dayMonth(shown)} ${shown.slice(0, 4)}` : <span className="opacity-55">Pick a date</span>}
              <CalendarDays aria-hidden className="size-4 shrink-0 opacity-55" />
            </>
          )}
        </PopoverTrigger>
        <PopoverContent arrow={false} sideOffset={6} align={words === undefined ? "start" : "center"} aria-label="Calendar" initialFocus={(type) => (type === "touch" ? true : (document.querySelector<HTMLElement>('[data-slot="popover-content"] [role="grid"] [tabindex="0"]') ?? true))} className="w-[min(20.5rem,calc(100vw-1.5rem))] rounded-2xl md:w-[18.5rem]">
          <Calendar value={isValidDate(shown) ? shown : ""} min={min} max={max} onPick={pick} onClear={required ? undefined : () => pick("")} />
        </PopoverContent>
      </Popover>
      <input
        {...props}
        ref={input}
        type="date"
        value={value}
        defaultValue={defaultValue}
        min={min}
        max={max}
        required={required}
        disabled={disabled}
        tabIndex={-1}
        aria-hidden
        className="pointer-events-none absolute inset-0 size-full opacity-0"
        onChange={(e) => {
          setMissing(false);
          setTyped(e.target.value);
          onChange?.(e);
        }}
        onInvalid={(e) => {
          // The browser would point its own message at the unseen field: open the calendar instead.
          e.preventDefault();
          setMissing(true);
          const form = e.currentTarget.form;
          const wrong = form ? Array.from(form.elements).filter((el) => el.matches("input:invalid,select:invalid,textarea:invalid")) : [];
          if (wrong.every((el) => (el as HTMLInputElement).type === "date") && wrong[0] === e.currentTarget) setOpen(true);
        }}
      />
    </span>
  );
}
