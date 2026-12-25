/**
 * Central app configuration — the ONE place for identity, locale and module settings.
 *
 * The brand is "hub" (DECISIONS C90, DESIGN.md). Nothing else in the codebase hard-codes the app
 * name, currency or reminder lead times; everything reads from here.
 *
 *   Colours / radius  → src/theme/theme.css
 *   Fonts             → src/theme/fonts.ts
 *   Name / logo / ... → this file
 */

export type ModuleKey = "vehicles" | "electricity" | "bills" | "cheques" | "warranties";

/** Pages that belong to the app itself rather than to one module (shown under Home in the sidebar). */
export type SharedPageConfig = {
  key: string;
  label: string;
  /** Short name for the phone bar and desktop rail. */
  navLabel: string;
  href: string;
  icon: string;
};

export type ModuleConfig = {
  key: ModuleKey;
  label: string;
  /** Short name for the phone bar and desktop rail. */
  navLabel: string;
  description: string;
  href: string;
  /** Icon name from src/components/shell/icons.tsx. */
  icon: string;
  enabled: boolean;
  /**
   * Only the owners get this module: it is hidden from everyone else, the demo and signed-out visitors
   * (nav, More, the 404 links), and its page and actions refuse them (issue #178, C158).
   */
  ownerOnly?: boolean;
};

export const appConfig = {
  // ---- Identity (the hub brand, DECISIONS C90; the look is in DESIGN.md) ---------------------
  name: "hub",
  shortName: "hub",
  tagline: "Access. Track. Manage.",
  description: "One private place to keep on top of the house: two meters, bills, vehicles and reminders.",

  /** The live address (HOSTING.md, C115), for links in notifications, which are read outside the app. */
  siteUrl: "https://hub.anujajay.com",

  /** The signature in the footer of every page (issue #275, the same one as the SolarEdge dashboard). */
  author: {
    name: "Anuja Jayasinghe",
    url: "https://anujajay.com",
    github: "https://github.com/Anuja-jayasinghe",
  },
  /** The public repository: the footer's version links to this version's release notes. */
  repoUrl: "https://github.com/Anuja-jayasinghe/personal-hub",

  /**
   * Who the plan-ahead emails come from (N.2, C141): Resend, from the verified sending subdomain. Not a
   * secret. The address they go to is the NOTIFY_EMAIL_TO setting, never in the code.
   */
  emailFrom: "hub <notify@mail.hub.anujajay.com>",

  logo: {
    /** The mark itself is src/components/brand/hub-mark.tsx; this is its accessible name. */
    alt: "hub",
  },

  /** Background colour for the browser bar and the installed app (matches --background in theme.css). */
  themeColor: "#000000",

  // ---- Locale & money (DECISIONS C21) -----------------------------------------------------
  currency: {
    code: "LKR",
    /** Used for number/date formatting. */
    locale: "en-LK",
    /** Fraction digits shown for amounts. */
    fractionDigits: 2,
  },
  /** Confirmed (DECISIONS C25). Used to decide what "today" is for reminders. */
  timeZone: "Asia/Colombo",

  // ---- Reminders (DECISIONS C20): days before a due date that an item gets flagged ----------
  reminders: {
    leadDays: [30, 14, 7, 1, 0],
  },

  // ---- Vehicles (Phase 1) -----------------------------------------------------------------------
  vehicles: {
    /**
     * What kind of vehicle it is. Each type picks the icon shown when a vehicle has no cover photo,
     * so a bike does not look like a car. `icon` is a name from src/components/vehicles/vehicle-icons.ts.
     * Add a line here to add a type; the stored value is the `key`, so do not rename one in use.
     */
    types: [
      { key: "car", label: "Car", icon: "car" },
      { key: "suv", label: "SUV / Jeep", icon: "suv" },
      { key: "van", label: "Van", icon: "van" },
      { key: "pickup", label: "Pickup / Truck", icon: "truck" },
      { key: "motorbike", label: "Motorbike", icon: "motorbike" },
      { key: "scooter", label: "Scooter", icon: "scooter" },
      { key: "bicycle", label: "Bicycle", icon: "bicycle" },
      { key: "three-wheeler", label: "Three-wheeler", icon: "three-wheeler" },
      { key: "bus", label: "Bus", icon: "bus" },
      { key: "other", label: "Other", icon: "car" },
    ] as readonly { key: string; label: string; icon: string }[],
    fuelTypes: ["Petrol", "Diesel", "Hybrid", "Electric", "Other"] as readonly string[],
    /** Suggestions for the service type box (Phase 1.2); anything else can be typed in. */
    serviceTypes: ["Full service", "Engine oil change", "Tyres", "Brakes", "Battery", "Maintenance", "Other"] as readonly string[],
    /** A type that got a new name: its old name in lower case, and what it is called now (C448). */
    renamedServiceTypes: { "oil change": "Engine oil change" } as Readonly<Record<string, string>>,
    /**
     * The oil-change marker (V.1a, C147): a service of one of these types sets the next-oil-change date this
     * many months later, with the km shown beside it (a glance only; nothing reminds by km, C24). These are only
     * the defaults: the owner changes them in Settings, and `getRules()` gives the numbers in force.
     */
    oilChange: { months: 6, km: 2500, types: ["Engine oil change", "Full service"] as readonly string[] },
    /**
     * Renewals that expire (Phase 1.3, DECISIONS C23: the driving license is not here, C45).
     * `leadDays` is optional: leave it out to use the app-wide reminder lead times above, or set
     * it to warn earlier for one type, e.g. { label: "Insurance", leadDays: [60, 30, 14, 7, 1, 0] }.
     */
    renewalTypes: [
      { label: "Revenue licence" },
      { label: "Insurance" },
      { label: "Emission test" },
    ] as readonly { label: string; leadDays?: readonly number[] }[],
  },

  // ---- Electricity (Phase 2) ----------------------------------------------------------------------
  electricity: {
    /** Length of a billing cycle in days, used to project usage ("at this rate: ~N kWh per cycle"). */
    billingCycleDays: 30,
    /**
     * The two-slab rule (DECISIONS C82), in units (kWh) per billing cycle. The price per unit jumps
     * after `lowUnits`, so one meter should stay at `lowUnits` or below while the other may run up to
     * `highUnits`; the first meter to cross `lowUnits` becomes the one allowed up to `highUnits`.
     * A meter is "near" its limit when it has `nearUnits` or fewer units left. Change the targets here.
     */
    limits: { lowUnits: 120, highUnits: 180, nearUnits: 10 },
    /** A meter counts as overdue for a check once its newest reading is this many days old (2b.4). */
    checkEveryDays: 5,
  },

  // ---- Bills & subscriptions (Phase 3) -------------------------------------------------------------
  bills: {
    /** How many days ahead the Upcoming list on the Bills page looks (overdue items are always shown). */
    upcomingDays: 60,
    /** How many months ahead the calendar can be moved forward. */
    calendarMonthsAhead: 12,
  },

  // ---- Files (Settings › Data and backup, R.6) ------------------------------------------------------
  storage: {
    /** The storage allowance the "files stored" line is drawn against: 1 GB on the free Supabase plan. */
    allowanceBytes: 1024 * 1024 * 1024,
  },

  // ---- Shared pages (DECISIONS C35) ------------------------------------------------------------
  sharedPages: [
    { key: "reminders", label: "Reminders", navLabel: "Reminders", href: "/reminders", icon: "bell" },
  ] satisfies SharedPageConfig[],

  // ---- Modules (DECISIONS C1): flip `enabled` to show/hide a module in navigation ------------
  modules: [
    {
      key: "vehicles",
      label: "Vehicles",
      navLabel: "Vehicles",
      description: "Services, licence and insurance renewals, and mileage.",
      href: "/vehicles",
      icon: "car",
      enabled: true,
    },
    {
      key: "electricity",
      label: "Electricity",
      navLabel: "Electricity",
      description: "Meter readings, bills and a running total since your last bill.",
      href: "/electricity",
      icon: "zap",
      enabled: true,
    },
    {
      key: "bills",
      label: "Bills & subscriptions",
      navLabel: "Bills",
      description: "Payment dates, amounts and history.",
      href: "/bills",
      icon: "receipt",
      enabled: true,
    },
    {
      key: "cheques",
      label: "Cheques",
      navLabel: "Cheques",
      description: "Cheques you have received, and when to deposit them.",
      href: "/cheques",
      icon: "cheque",
      enabled: true,
      ownerOnly: true,
    },
    {
      key: "warranties",
      label: "Warranties",
      navLabel: "Warranties",
      description: "What is covered, until when, and where the proof is.",
      href: "/warranties",
      icon: "shield",
      enabled: true,
    },
  ] satisfies ModuleConfig[],
} as const;

export type AppConfig = typeof appConfig;

export const enabledModules = appConfig.modules.filter((m) => m.enabled);

/** The enabled modules everyone may be pointed to (a 404 page shows no owner-only module, issue #178). */
export const publicModules: readonly ModuleConfig[] = enabledModules.filter((m) => !(m as ModuleConfig).ownerOnly);

/** True when a module is switched on in `appConfig.modules`; route pages use it to 404 when off. */
export function isModuleEnabled(key: ModuleKey): boolean {
  return appConfig.modules.some((m) => m.key === key && m.enabled);
}
