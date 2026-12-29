import "server-only";
import { createHash } from "node:crypto";
import { appConfig } from "@/config/app.config";
import { describeDays } from "@/features/reminders/engine";
import { todayIn } from "@/lib/dates";
import { bigDateRow, buttonRow, defuseLinks, emailFrame, headingRow, listRows } from "@/lib/email-frame";
import { NotSentError, type ChannelSender, type SendContext } from "./channels";
import type { Message, Notice } from "./planner";
import { NOTIFICATION_STEPS, type DatedEventKey } from "./steps";

export { defuseLinks, escapeHtml } from "@/lib/email-frame";

/**
 * The plan-ahead email (Notifications N.2, DECISIONS C139 and C141). Resend's REST API through `fetch`
 * (no SDK), from `appConfig.emailFrom` on the verified sending subdomain, to the owner's address.
 *
 * Settings: RESEND_API_KEY (a send-only key restricted to the sending domain) and NOTIFY_EMAIL_TO (the
 * owner's delivery address, a tagged Gmail address). Both are secrets: neither is ever logged, stored
 * in an error or put in the idempotency key, and neither is in the code.
 *
 * Outcomes, as N.1's send log needs them (log.ts):
 *  - 2xx: sent;
 *  - 400, 401, 403, 404, 422, 429: Resend refused it, nothing went out: `NotSentError` (retried while
 *    timely, at most MAX_FAILED_TRIES times);
 *  - anything else: retry up to three times immediately with the exact same body and idempotency key.
 *    This safely recovers transient 409, 5xx, timeout and network failures within Resend's idempotency
 *    window. If the outcome remains unknown, the log keeps it pending and the daily run never repeats it.
 *
 * The message words come from the planner, which never puts an amount, a plate or free text in them.
 * Names people typed (bill names, service types, vehicle nicknames) are escaped in the HTML, and a
 * zero-width space after ".", ":" and "/" keeps Gmail from turning URL-like text into a link.
 * The look is the shared frame (src/lib/email-frame.ts, C353).
 */

export const RESEND_URL = "https://api.resend.com/emails";
export const SEND_TIMEOUT_MS = 10_000;
export const RESEND_ATTEMPTS = 3;
const RETRY_WAIT_MS = [200, 800] as const;

/** The statuses where Resend says it did not accept the message. 409 is not one of them (see above). */
const REFUSED = new Set([400, 401, 403, 404, 422, 429]);

export type EmailEnv = { RESEND_API_KEY?: string; NOTIFY_EMAIL_TO?: string; [name: string]: string | undefined };
export type EmailSetup = { apiKey: string; notifyTo: string };

const looksLikeAddress = (s: string) => /^[^\s@<>",]+@[^\s@<>",]+\.[^\s@<>",]+$/.test(s);

/** The two settings, trimmed, or null when either is missing (the email channel then stays a dry run). */
export function emailSetup(env: EmailEnv): EmailSetup | null {
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const notifyTo = env.NOTIFY_EMAIL_TO?.trim() ?? "";
  return apiKey && looksLikeAddress(notifyTo) ? { apiKey, notifyTo } : null;
}

const GMAIL_DOMAINS = new Set(["gmail.com", "googlemail.com"]);

/**
 * An address as its mailbox: lower-cased and, for Gmail only, without its "+tag" and without dots in the
 * name, with googlemail.com as gmail.com (Gmail delivers all of those to the same inbox):
 * `Me.Name+tag@GoogleMail.com` → `mename@gmail.com`. At any other provider a "+tag" is not known to
 * mean the same mailbox (some providers treat `a+b` as a different user), so it is kept as it is. An
 * address with no name in front of the "@" is returned as it is (L2, N.2 review).
 */
export function mailbox(address: string): string {
  const clean = address.trim().toLowerCase();
  const at = clean.lastIndexOf("@");
  if (at < 1) return clean;
  let local = clean.slice(0, at);
  let domain = clean.slice(at + 1);
  if (GMAIL_DOMAINS.has(domain)) {
    local = local.split("+")[0].replace(/\./g, "");
    // "+tag@gmail.com" has nothing in front of the tag: it names no mailbox.
    if (!local) return clean;
    domain = "gmail.com";
  }
  return `${local}@${domain}`;
}

/**
 * Where an owner's email goes: NOTIFY_EMAIL_TO when it is the same mailbox as the owner's own address
 * (ignoring case; for Gmail also the +tag, the dots and googlemail.com), so every hub email
 * arrives at the tagged address; any other owner gets it at their own address.
 */
export function deliveryAddress(recipient: string, notifyTo: string): string {
  return mailbox(recipient) === mailbox(notifyTo) ? notifyTo : recipient;
}

/** For Settings: `name+tag@example.com` → `na•••+tag@example.com`. Never the whole local part. */
export function maskAddress(address: string): string {
  const at = address.lastIndexOf("@");
  if (at < 1) return "•••";
  const local = address.slice(0, at);
  const plus = local.indexOf("+");
  const base = plus >= 0 ? local.slice(0, plus) : local;
  const tag = plus >= 0 ? local.slice(plus) : "";
  const shown = base.length > 3 ? base.slice(0, 2) : base.slice(0, 1);
  return `${shown}•••${tag}@${address.slice(at + 1)}`;
}

/** One line, without control characters, C0 or C1 (a subject is a header). */
export const oneLine = (value: string) => value.replace(/[\u0000-\u001f\u007f-\u009f]+/g, " ").replace(/\s+/g, " ").trim();

/** A link into the hub: the site address plus an app path (anything else falls back to Reminders). */
const hubLink = (href: string) => `${appConfig.siteUrl}${href.startsWith("/") && !href.startsWith("//") ? href : "/reminders"}`;

/** Only owners get emails, and the email switch is in their Settings (C461). */
export const SETTINGS_PATH = "/settings/notifications";
const FOOTER = "Only sent when something is new.";
const CHANGE = "Change this";

export type RenderedEmail = { subject: string; text: string; html: string };

const textFooter = (line = FOOTER) => ["", line, `${CHANGE}: ${hubLink(SETTINGS_PATH)}`];

const html = (subject: string, bodyHtml: string, footer = FOOTER) =>
  emailFrame({ subject, bodyHtml, footer, changeHref: hubLink(SETTINGS_PATH) });

/** A system notice (N.3: "iPhone stopped accepting pushes") speaks for itself; a planner notice says when. */
const isSystem = (n: Notice) => n.step === "system";
const noteOf = (n: Notice) => defuseLinks(isSystem(n) ? n.body : describeDays(n.daysUntil));

/** The parts of a planner notice the design shows apart. Only the planner's words and names (C139). */
function parts(n: Notice) {
  const rule = NOTIFICATION_STEPS[n.event as DatedEventKey];
  const what = n.item.notice?.what ?? "A reminder";
  const who = n.item.notice?.who;
  return {
    title: defuseLinks(`${what} ${rule.verb}`),
    who: who ? defuseLinks(who) : "",
    days: describeDays(n.daysUntil),
    place: rule.place,
    // A vehicle's button opens that vehicle; anything else opens its section.
    open: (n.event === "renewal" || n.event === "service") && who ? defuseLinks(who) : rule.place,
  };
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** The device labels that do not read well after "Your" (push/subscription.ts). */
const DEVICE_WORDS: Record<string, string> = { Android: "Android device", Windows: "Windows computer", Browser: "browser" };

/** The one email about a device that stopped taking pushes (C140), in the design's own words. */
function pushGoneEmail(subject: string, n: Notice): RenderedEmail {
  const label = n.title.replace(/ stopped accepting pushes$/, "");
  const device = defuseLinks(DEVICE_WORDS[label] ?? label);
  const heading = `Your ${device} stopped getting notifications`;
  const body = `The ${appConfig.name} could no longer reach it, so it was removed. To get them again, open the ${appConfig.name} from your Home Screen and turn pushes on in Settings.`;
  return {
    subject,
    text: [heading, "", body, "", hubLink(n.href), ...textFooter()].join("\n"),
    html: html(subject, headingRow(heading, body) + buttonRow("Open Settings", hubLink(n.href))),
  };
}

/**
 * The email for one batched message (C353). The subject is the planner's (C139): `hub · <what> · <when>`,
 * or `hub · N things coming up`. One thing is a large date tile, its words and a button; several are a
 * row each, linking to their own page, and one button to the hub.
 */
export function renderEmail(message: Message): RenderedEmail {
  const subject = oneLine(message.title);
  const notices = message.notices;
  const [first] = notices;

  if (notices.length === 1 && first.event === "push-gone") return pushGoneEmail(subject, first);

  if (notices.length === 1 && isSystem(first)) {
    const title = defuseLinks(first.title);
    const body = defuseLinks(first.body);
    return {
      subject,
      text: [title, "", body, "", hubLink(first.href), ...textFooter()].join("\n"),
      html: html(subject, headingRow(title, body) + buttonRow(`Open the ${appConfig.name}`, hubLink(first.href))),
    };
  }

  if (notices.length === 1) {
    const p = parts(first);
    const heading = `${p.title} ${lowerFirst(p.days)}`;
    return {
      subject,
      text: [heading, ...(p.who ? [p.who] : []), "", hubLink(first.href), ...textFooter()].join("\n"),
      html: html(subject, bigDateRow(first.dueDate) + headingRow(heading, p.who, 20) + buttonRow(`Open ${p.open}`, hubLink(first.href))),
    };
  }

  const items = notices.map((n) => {
    if (isSystem(n)) return { date: null, title: defuseLinks(n.title), note: noteOf(n), href: hubLink(n.href) };
    const p = parts(n);
    return { date: n.dueDate, title: p.title, note: p.who ? `${p.who} · ${lowerFirst(p.days)}` : p.days, href: hubLink(n.href) };
  });
  const heading = notices.every(isSystem) ? `${notices.length} updates` : `${notices.length} things coming up`;
  const open = hubLink(message.listHref ?? "/reminders");
  const text = [heading, "", ...items.map((i) => `• ${i.title} (${i.note})\n  ${i.href}`), ...textFooter()].join("\n");
  const gap = `<tr><td height="12" style="font-size:0;line-height:0;">&nbsp;</td></tr>`;
  return { subject, text, html: html(subject, headingRow(heading) + gap + listRows(items) + buttonRow(`Open the ${appConfig.name}`, open)) };
}

export const TEST_SUBJECT = `${appConfig.name} · Test`;

/** "Send a test email" in Settings: a fixed subject, no notices. */
export function renderTestEmail(): RenderedEmail {
  const heading = "Email works";
  const intro = "Reminders will arrive like this: renewals 30 days before, services 14, electricity bills 7.";
  const footer = "You asked for this test in Settings.";
  const open = hubLink("/");
  return {
    subject: TEST_SUBJECT,
    text: [heading, "", intro, "", open, ...textFooter(footer)].join("\n"),
    html: html(TEST_SUBJECT, headingRow(heading, intro) + buttonRow(`Open the ${appConfig.name}`, open), footer),
  };
}

const sha = (value: string) => createHash("sha256").update(value).digest("hex").slice(0, 32);

/**
 * Resend's Idempotency-Key for a notice email: the same recipient, day and notices give the same key,
 * so a repeated request within 24 hours cannot send twice. A hash: it never contains the address.
 */
export function noticeIdempotencyKey(to: string, day: string, dedupeKeys: readonly string[]): string {
  return `hub-email/${sha([to.toLowerCase(), day, ...[...dedupeKeys].sort()].join("\n"))}`;
}

/** The test email's key: one per address and minute (the button is limited to one a minute). */
export function testIdempotencyKey(to: string, now: Date): string {
  return `hub-email-test/${sha(`${to.toLowerCase()}\n${now.toISOString().slice(0, 16)}`)}`;
}

/**
 * Takes anything secret out of a provider message before it is stored or shown: the key and the
 * addresses given, anything that looks like an email address, a Resend key or a bearer token.
 */
export function scrubSecrets(text: string, secrets: readonly string[] = []): string {
  let out = text;
  for (const s of secrets) {
    if (s.length < 4) continue;
    out = out.replace(new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), "[hidden]");
  }
  return out
    .replace(/[^\s@<>"'(),;:]+@[^\s@<>"'(),;:]+/g, "[address]")
    .replace(/\bre_[A-Za-z0-9_-]{4,}/g, "[key]")
    .replace(/Bearer\s+\S+/gi, "Bearer [hidden]");
}

export type SendDeps = {
  fetch?: typeof fetch;
  timeoutMs?: number;
};

export type OutgoingEmail = RenderedEmail & { to: string; idempotencyKey: string };

/** Resend's error body is `{ statusCode, name, message }`; only a safe name and a scrubbed message are kept. */
async function refusalDetail(res: Response, secrets: readonly string[]): Promise<string> {
  try {
    const body = (await res.json()) as { name?: unknown; message?: unknown };
    const name = typeof body.name === "string" && /^[a-z_]{1,48}$/.test(body.name) ? body.name : "";
    const message = typeof body.message === "string" ? scrubSecrets(body.message, secrets).slice(0, 160) : "";
    return [name, message].filter(Boolean).join(": ");
  } catch {
    return "";
  }
}

/**
 * POSTs one email to Resend. Resolves when Resend accepted it; throws `NotSentError` when Resend
 * refused it; retries unknown 409/5xx/timeout/network outcomes up to three times with the same request,
 * then throws a plain Error so the send log records an unknown outcome.
 * Error messages never include the key, the address or the body. Nothing is logged here.
 */
export async function postToResend(setup: EmailSetup, email: OutgoingEmail, deps: SendDeps = {}): Promise<void> {
  const doFetch = deps.fetch ?? fetch;
  const secrets = [setup.apiKey, setup.notifyTo, email.to];
  const body = JSON.stringify({ from: appConfig.emailFrom, to: [email.to], subject: email.subject, text: email.text, html: email.html });
  let lastTransient: Error | null = null;
  for (let attempt = 0; attempt < RESEND_ATTEMPTS; attempt++) {
    let res: Response;
    try {
      res = await doFetch(RESEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${setup.apiKey}`,
          "Content-Type": "application/json",
          "Idempotency-Key": email.idempotencyKey,
        },
        body,
        signal: AbortSignal.timeout(deps.timeoutMs ?? SEND_TIMEOUT_MS),
        cache: "no-store",
      });
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      lastTransient = name === "TimeoutError" || name === "AbortError"
        ? new Error(`Resend did not answer within ${Math.round((deps.timeoutMs ?? SEND_TIMEOUT_MS) / 1000)} s`)
        : new Error("Could not reach Resend (network error)");
    }
    if (lastTransient === null && res!.ok) return;
    if (lastTransient === null && REFUSED.has(res!.status)) {
      const detail = await refusalDetail(res!, secrets);
      throw new NotSentError(`Resend refused it (${res!.status}${detail ? `, ${detail}` : ""})`);
    }
    if (lastTransient === null) {
      lastTransient = new Error(res!.status === 409
        ? "Resend answered 409 (the same request may be in progress or done)"
        : `Resend answered ${res!.status}`);
    }
    if (attempt < RESEND_ATTEMPTS - 1) {
      await new Promise((resolve) => setTimeout(resolve, RETRY_WAIT_MS[attempt]));
      lastTransient = null;
    }
  }
  throw lastTransient ?? new Error("Resend could not confirm delivery after safe retries");
}

/**
 * The email channel for the daily run. "Implemented" only while both settings are present (read when
 * asked, not when loaded); the run also needs the owner's switch in Settings before it sends. The day
 * in the idempotency key is the run's own day (`context.today`); without one, today in the app time zone.
 */
export function emailSender(env: () => EmailEnv = () => process.env, deps: SendDeps = {}): ChannelSender {
  return {
    channel: "email",
    get implemented() {
      return emailSetup(env()) !== null;
    },
    async send(message: Message, context?: SendContext) {
      const setup = emailSetup(env());
      if (!setup) throw new NotSentError("Email is not set up (RESEND_API_KEY or NOTIFY_EMAIL_TO missing).");
      const to = deliveryAddress(message.recipient, setup.notifyTo);
      const day = context?.today ?? todayIn(appConfig.timeZone, new Date());
      const idempotencyKey = noticeIdempotencyKey(
        to,
        day,
        message.notices.map((n) => n.dedupeKey),
      );
      await postToResend(setup, { ...renderEmail(message), to, idempotencyKey }, deps);
    },
  };
}
