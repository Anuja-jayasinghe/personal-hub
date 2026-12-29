import { appConfig } from "@/config/app.config";
import { dayMonth, todayIn } from "@/lib/dates";

const { code, locale, fractionDigits } = appConfig.currency;

const moneyFormatter = new Intl.NumberFormat(locale, {
  style: "currency",
  currency: code,
  minimumFractionDigits: fractionDigits,
  maximumFractionDigits: fractionDigits,
});

/** Formats an amount in the app currency (DECISIONS C21), e.g. "LKR 1,250.00". */
export function formatMoney(amount: number): string {
  return moneyFormatter.format(amount);
}

/** An amount without the currency, for rows that are plainly money (the boards): "31,200", or "31,200.50" when there are cents. */
export function plainAmount(amount: number): string {
  const cents = Math.round(amount * 100);
  return (cents / 100).toLocaleString("en-US", { minimumFractionDigits: cents % 100 ? 2 : 0, maximumFractionDigits: 2 });
}

/** The same with the currency: "LKR 13,171". */
export const shortMoney = (amount: number): string => `${code} ${plainAmount(amount)}`;

/**
 * Formats a date in the app time zone, e.g. "13 Nov 2026". Built from the calendar day, not the locale's own
 * pattern: that pattern changes with the Node version ("Nov 13, 2026" on 26) and could differ from the browser's.
 */
export function formatDate(date: Date | string | number): string {
  const day = todayIn(appConfig.timeZone, new Date(date));
  return `${dayMonth(day)} ${day.slice(0, 4)}`;
}

const TRAILING_AMOUNT = new RegExp(` · (${code}\\s[\\d,.]+)$`);

/** Splits "Water · LKR 1,150.00" into its name and its amount, for rows too narrow to carry both on one line. */
export function splitAmount(title: string): { name: string; amount: string | null } {
  const found = TRAILING_AMOUNT.exec(title);
  return found ? { name: title.slice(0, found.index), amount: found[1] } : { name: title, amount: null };
}

/** Human-readable file size, e.g. "2.4 MB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Today's date as "YYYY-MM-DD" in the app time zone (DECISIONS C25). Reads the clock, so only
 * call it from request-time code (after `await connection()`), never while pre-rendering.
 */
export function todayInAppTz(): string {
  return todayIn(appConfig.timeZone, new Date());
}

/** The hour it is now (0 to 23) in the app time zone, for the greeting on Home. Request time only. */
export function hourInAppTz(): number {
  return Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: appConfig.timeZone }).format(new Date()));
}

const monthFormatter = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" });

/** Formats a "YYYY-MM" month, e.g. "Oct 2026" (the full year, so it is never read as a day). */
export function formatMonth(month: string): string {
  return monthFormatter.format(new Date(`${month}-01T00:00:00Z`));
}

const monthNameFormatter = new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" });

/** The name of a "YYYY-MM" month, e.g. "October". */
export function monthName(month: string): string {
  return monthNameFormatter.format(new Date(`${month}-01T00:00:00Z`));
}
