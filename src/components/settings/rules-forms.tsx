"use client";

import { Minus, Plus } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { SaveButton } from "@/components/shared/save-button";
import { useSaveForm } from "@/components/shared/use-save-form";
import { DaysPicture, SlabPicture } from "@/components/settings/rules-pictures";
import { SettingsColumn, SettingsColumns, SettingsSection } from "@/components/settings/settings-ui";
import { initialActionState } from "@/features/shared/types";
import { saveOilRules, saveReminderDays, saveSlabRules } from "@/features/settings/actions";
import { leadDaysForm, oilMonthsForm, toggleDay } from "@/features/settings/reminder-forms";
import { LEAD_DAY_CHOICES, OIL_LIMITS, RULE_LIMITS, type HubRules, type SlabInput } from "@/features/settings/rules";

function Problem({ error }: { error?: string }) {
  return error ? (
    <p role="alert" className="text-sm text-destructive">
      {error}
    </p>
  ) : null;
}

/** The two round-cornered buttons of every stepper here. */
const STEP_BUTTON = "flex size-11 items-center justify-center rounded-xl border bg-raised outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40";

/** −, the number in Geist, + (DESIGN.md "Steppers"); also typeable. Sends its value under `name`; `onValue` hears every change. */
function Stepper({
  name,
  label,
  hint,
  unit,
  initial,
  step: size = 1,
  onValue,
}: {
  name: keyof typeof RULE_LIMITS | keyof typeof OIL_LIMITS;
  label: string;
  hint: string;
  unit: string;
  initial: number;
  /** How much one tap of − or + changes the number. */
  step?: number;
  onValue?: (value: string) => void;
}) {
  const { min, max } = name in RULE_LIMITS ? RULE_LIMITS[name as keyof typeof RULE_LIMITS] : OIL_LIMITS[name as keyof typeof OIL_LIMITS];
  const [value, setOwn] = useState(String(initial));
  const setValue = (next: string) => {
    setOwn(next);
    onValue?.(next);
  };
  const n = Number(value);
  const step = (d: number) => setValue(String(Math.min(max, Math.max(min, (Number.isFinite(n) ? n : initial) + d * size))));
  return (
    <div className="flex min-h-16 items-center gap-2 py-2">
      <label htmlFor={`rule-${name}`} className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-[0.9375rem] font-semibold">{label}</span>
        <span className="text-[0.78125rem] text-muted-foreground">{hint}</span>
      </label>
      <div className="flex shrink-0 items-center gap-1.5">
        <button type="button" className={STEP_BUTTON} onClick={() => step(-1)} disabled={n <= min} aria-label={`${label}: one less`}>
          <Minus className="size-4" aria-hidden />
        </button>
        <span className="flex w-[4.5rem] flex-col items-center">
        <input
          id={`rule-${name}`}
          name={name}
          inputMode="numeric"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/[^0-9]/g, ""))}
          className="h-8 w-full rounded-md bg-transparent text-center font-mono text-base font-medium tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
          <span className="font-mono text-[0.625rem] tracking-[0.12em] text-label uppercase">{unit}</span>
        </span>
        <button type="button" className={STEP_BUTTON} onClick={() => step(1)} disabled={n >= max} aria-label={`${label}: one more`}>
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
    </div>
  );
}

type SlabKey = keyof typeof RULE_LIMITS;

/**
 * Meters and rules (S.2b, C107, C462): the meters and the slab rule, and beside them a picture of the rule that
 * follows every tap, saved or not. A number that is being typed and makes no sense yet keeps its last good one there.
 */
export function SlabRules({ rules, meters }: { rules: HubRules; meters: React.ReactNode }) {
  const [picture, setPicture] = useState<SlabInput>(rules);
  const follow = (key: SlabKey, value: string) => {
    const n = Number(value);
    if (value !== "" && n >= RULE_LIMITS[key].min && n <= RULE_LIMITS[key].max) setPicture((now) => ({ ...now, [key]: n }));
  };
  return (
    <SettingsColumns>
      <SettingsColumn>
        {meters}
        <SettingsSection label="The slab rule" note="The pace, the warnings, the meter checks and the reminders all follow these numbers.">
          <SlabRulesForm rules={rules} onValue={follow} />
        </SettingsSection>
      </SettingsColumn>
      {/* Stays in view beside the steppers, which are longer than a laptop is high. */}
      <SettingsColumn second className="xl:sticky xl:top-7">
        <SettingsSection label="How it works">
          <SlabPicture rules={picture} />
        </SettingsSection>
      </SettingsColumn>
    </SettingsColumns>
  );
}

/** The slab rule and the meter rhythm, editable (S.2b, C107; board HSettingsMore). */
function SlabRulesForm({ rules, onValue }: { rules: HubRules; onValue: (key: SlabKey, value: string) => void }) {
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(saveSlabRules, { editing: true, stays: true });
  return (
    <form ref={formRef} {...formProps} className="flex flex-col gap-3">
      <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
        <Stepper name="lowUnits" label="Low slab" hint="one meter stays at or under this" unit="units" initial={rules.lowUnits} onValue={(v) => onValue("lowUnits", v)} />
        <Stepper name="highUnits" label="High slab" hint="the other may run up to this" unit="units" initial={rules.highUnits} onValue={(v) => onValue("highUnits", v)} />
        <Stepper name="nearUnits" label="Warn when this close" hint="units left before a slab" unit="units" initial={rules.nearUnits} onValue={(v) => onValue("nearUnits", v)} />
        <Stepper name="checkEveryDays" label="Read each meter every" hint="when the hub asks for a reading" unit="days" initial={rules.checkEveryDays} onValue={(v) => onValue("checkEveryDays", v)} />
        <Stepper name="billingCycleDays" label="Billing cycle" hint="days between bills, for the pace" unit="days" initial={rules.billingCycleDays} onValue={(v) => onValue("billingCycleDays", v)} />
      </div>
      <Problem error={error} />
      <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
        Save the rules
      </SaveButton>
    </form>
  );
}

const chip = "min-h-11 rounded-xl border px-4 font-mono text-[0.8125rem] font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring";

/**
 * How often the oil is changed (C147; board Sm): the months on a stepper, saved on each tap. The km shown
 * beside the date and which service types count are not on the board and are rarely changed, so they stay
 * folded under it with their own Save.
 */
function OilChangeForm({ rules }: { rules: HubRules }) {
  const { min, max } = OIL_LIMITS.oilChangeMonths;
  const [months, setOptimistic] = useOptimistic(rules.oilChangeMonths);
  const [monthsError, setMonthsError] = useState<string>();
  const [, startTransition] = useTransition();
  // The months are saved by their own taps; this form sends them along as they are.
  const { formRef, formProps, phase, error, ready, finish } = useSaveForm(
    (prev, fd) => {
      fd.set("oilChangeMonths", String(months));
      return saveOilRules(prev, fd);
    },
    { editing: true, stays: true },
  );

  const step = (by: number) =>
    startTransition(async () => {
      const next = Math.min(max, Math.max(min, months + by));
      setOptimistic(next);
      const res = await saveOilRules(initialActionState, oilMonthsForm(next, rules)).catch(() => ({ ok: false, error: undefined }));
      setMonthsError(res.ok ? undefined : (res.error ?? "Could not save."));
    });

  return (
    <div className="flex flex-col divide-y divide-raised rounded-2xl border bg-card px-4">
      <div className="flex min-h-16 items-center gap-3">
        <span className="min-w-0 flex-1 text-sm">Every</span>
        <button type="button" className={STEP_BUTTON} onClick={() => step(-1)} disabled={months <= min} aria-label="Every: one month less">
          <Minus className="size-4" aria-hidden />
        </button>
        <span aria-live="polite" className="min-w-20 text-center font-mono text-sm font-medium tabular-nums">
          {months} {months === 1 ? "month" : "months"}
        </span>
        <button type="button" className={STEP_BUTTON} onClick={() => step(1)} disabled={months >= max} aria-label="Every: one month more">
          <Plus className="size-4" aria-hidden />
        </button>
      </div>
      {monthsError ? (
        <p role="alert" className="py-3 text-sm text-status-overdue">
          {monthsError}
        </p>
      ) : null}
      <details className="group/oil">
        <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
          <span className="min-w-0 flex-1 py-3 text-[0.8125rem] text-muted-foreground">
            Or {rules.oilChangeKm.toLocaleString("en-US")} km, after {rules.oilChangeTypes.join(", ").toLowerCase()}
          </span>
          <span className="text-sm font-medium text-primary group-open/oil:hidden">Change</span>
          <span className="hidden text-sm font-medium text-muted-foreground group-open/oil:inline">Close</span>
        </summary>
        <form ref={formRef} {...formProps} className="flex flex-col gap-3 pb-4">
          <Stepper name="oilChangeKm" label="Or after" hint="shown beside the date; nothing reminds by km" unit="km" initial={rules.oilChangeKm} step={500} />
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-semibold">Services that set it</span>
            <input
              name="oilChangeTypes"
              defaultValue={rules.oilChangeTypes.join(", ")}
              maxLength={400}
              className="h-11 rounded-lg border bg-background px-3 text-base outline-none focus-visible:border-primary md:text-sm focus-visible:ring-1 focus-visible:ring-primary"
            />
            <span className="text-xs text-muted-foreground">Service types, separated by commas. Capital letters and spaces do not matter.</span>
          </label>
          <Problem error={error} />
          <SaveButton type="submit" phase={phase} disabled={!ready} onSaved={finish}>
            Save the engine oil rule
          </SaveButton>
        </form>
      </details>
    </div>
  );
}

const dayLabel = (d: number) => (d === 0 ? "On the day" : d === 1 ? "1 day" : `${d} days`);

/** Settings › Reminders (C107, C147, C462): the days, the oil change, and the days on a date in the calendar. */
export function ReminderRules({ rules, today, titled }: { rules: HubRules; today: string; titled?: boolean }) {
  const [picked, setPicked] = useOptimistic(rules.leadDays);
  return (
    <SettingsColumns>
      <SettingsColumn>
        <SettingsSection label="Reminders" titled={titled} note="How many days before a due date something is flagged. It is always flagged on the day, and stays until done.">
          <ReminderDaysForm picked={picked} setPicked={setPicked} />
        </SettingsSection>
        <SettingsSection label="Engine oil change" note="Dates only: the odometer never sets a reminder.">
          <OilChangeForm rules={rules} />
        </SettingsSection>
      </SettingsColumn>
      <SettingsColumn second>
        <SettingsSection label="On a real date">
          <DaysPicture picked={picked} today={today} />
        </SettingsSection>
      </SettingsColumn>
    </SettingsColumns>
  );
}

/** Which days before a due date things show up under the bell and on Home (C107; board Sm). Each tap saves. */
function ReminderDaysForm({ picked, setPicked }: { picked: readonly number[]; setPicked: (days: number[]) => void }) {
  const [error, setError] = useState<string>();
  const [, startTransition] = useTransition();
  const toggle = (d: number) => {
    const next = toggleDay(picked, d);
    if (!next) {
      setError("Keep at least one day.");
      return;
    }
    startTransition(async () => {
      setPicked(next);
      const res = await saveReminderDays(initialActionState, leadDaysForm(next)).catch(() => ({ ok: false, error: undefined }));
      setError(res.ok ? undefined : (res.error ?? "Could not save."));
    });
  };
  return (
    <div className="flex flex-col gap-2.5">
      <div role="group" aria-label="Days before" className="flex flex-wrap gap-2">
        {LEAD_DAY_CHOICES.map((d) => {
          const on = picked.includes(d);
          return (
            <button key={d} type="button" aria-pressed={on} onClick={() => toggle(d)} className={`${chip} ${on ? "border-input bg-raised text-foreground" : "bg-card text-muted-foreground hover:text-foreground"}`}>
              {dayLabel(d)}
            </button>
          );
        })}
      </div>
      {error ? (
        <p role="alert" className="text-sm text-status-overdue">
          {error}
        </p>
      ) : null}
    </div>
  );
}
