import { appConfig } from "@/config/app.config";

/**
 * The one frame for every email the hub sends (DECISIONS C353, board "Ml"): the black band with the mark,
 * the date tiles, one button and a footer line. Tables and inline styles only. Light is inline (mail apps
 * that ignore the media query, Gmail among them, show or darken that); dark and narrow screens are a
 * small <style> block. Pure, so a script can render the very same emails.
 *
 * The band is the only picture: one fixed address, the same in every email, so it tracks nobody. With
 * pictures blocked the black band and the name (its alt text) still show.
 *
 * Every function takes PLAIN text and escapes it here, except the `...Html` ones, which take HTML built
 * by these functions.
 */

export const EMAIL_BAND_PATH = "/brand/email-band.png";
export const emailBandUrl = () => `${appConfig.siteUrl}${EMAIL_BAND_PATH}`;

export function escapeHtml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Names people typed, made safe from auto-linking: a zero-width space after every ".", ":" and "/". */
export const defuseLinks = (value: string) => value.replace(/([.:/])/g, "$1​");

const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

type Palette = { bg: string; card: string; text: string; sub: string; line: string; tile: string; button: string; buttonText: string };
const LIGHT: Palette = { bg: "#F1F1F0", card: "#FFFFFF", text: "#111111", sub: "#5C5F62", line: "#E5E5E3", tile: "#F4F4F3", button: "#111111", buttonText: "#FFFFFF" };
const DARK: Palette = { bg: "#000000", card: "#0E0E10", text: "#F0F0F0", sub: "#A1A4A5", line: "#27272A", tile: "#19191C", button: "#F0F0F0", buttonText: "#000000" };

const darkCss = [
  `.hm-bg{background:${DARK.bg}!important}`,
  `.hm-card{background:${DARK.card}!important;border-color:${DARK.line}!important}`,
  `.hm-text{color:${DARK.text}!important}`,
  `.hm-sub{color:${DARK.sub}!important}`,
  `.hm-line{border-color:${DARK.line}!important}`,
  `.hm-tile{background:${DARK.tile}!important;border-color:${DARK.line}!important}`,
  `.hm-btn{background:${DARK.button}!important}`,
  `.hm-btntext{color:${DARK.buttonText}!important}`,
].join("");

const narrowCss = [
  ".hm-outer{padding:12px 10px 30px!important}",
  ".hm-pad{padding-left:24px!important;padding-right:24px!important}",
  ".hm-h1{font-size:25px!important}",
  ".hm-full{width:100%!important}",
  ".hm-top{padding-top:28px!important}",
].join("");

const row = (inner: string, padding: string, extra = "") => `<tr><td class="hm-pad${extra}" style="padding:${padding};">${inner}</td></tr>`;

/** The heading, with an optional sentence under it. */
export function headingRow(title: string, intro = "", top = 36): string {
  const sentence = intro ? `<p class="hm-sub" style="margin:10px 0 0;color:${LIGHT.sub};font:400 16px/1.55 ${FONT};">${escapeHtml(intro)}</p>` : "";
  return row(
    `<h1 class="hm-h1 hm-text" style="margin:0;color:${LIGHT.text};font:600 30px/1.2 ${FONT};letter-spacing:-0.02em;">${escapeHtml(title)}</h1>${sentence}`,
    `${top}px 40px 0`,
    // The first thing under the band sits closer on a phone.
    top === 36 ? " hm-top" : "",
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** A date tile for a calendar day "YYYY-MM-DD": the month over the day. */
function tile(date: string, big: boolean): string {
  const [, month, day] = date.split("-").map(Number);
  const size = big ? 84 : 58;
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="hm-tile" style="width:${size}px;background:${LIGHT.tile};border:1px solid ${LIGHT.line};border-radius:${big ? 18 : 14}px;border-collapse:separate;"><tr><td align="center" style="padding:${big ? "12px 0 13px" : "8px 0 9px"};"><div class="hm-sub" style="color:${LIGHT.sub};font:600 ${big ? 13 : 11}px/1 ${FONT};">${MONTHS[month - 1]}</div><div class="hm-text" style="margin-top:4px;color:${LIGHT.text};font:600 ${big ? 36 : 23}px/1 ${FONT};letter-spacing:-0.02em;">${day}</div></td></tr></table>`;
}

/** The large date tile above a single item's heading. */
export const bigDateRow = (date: string) => row(tile(date, true), "36px 40px 0", " hm-top");

export type ListItem = { date: string | null; title: string; note: string; href: string };

/** One row per item: its date tile (none for a notice without a due date), title and note; the row links. */
export function listRows(items: readonly ListItem[]): string {
  return items
    .map((item, i) => {
      const border = i === items.length - 1 ? 0 : 1;
      const date = item.date ? `<td width="74" style="padding:14px 0;">${tile(item.date, false)}</td>` : "";
      const note = item.note ? `<div class="hm-sub" style="margin-top:3px;color:${LIGHT.sub};font:400 14px/1.4 ${FONT};">${escapeHtml(item.note)}</div>` : "";
      return row(
        `<a href="${escapeHtml(item.href)}" class="hm-text" style="display:block;text-decoration:none;color:${LIGHT.text};"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>${date}<td class="hm-line" style="padding:14px 0;"><div class="hm-text" style="color:${LIGHT.text};font:600 17px/1.3 ${FONT};">${escapeHtml(item.title)}</div>${note}</td></tr></table></a><div class="hm-line" style="border-bottom:${border}px solid ${LIGHT.line};font-size:0;line-height:0;"></div>`,
        "0 40px",
      );
    })
    .join("\n");
}

/** Two columns in a rounded box: what, and how much of it. */
export function tableRow(rows: readonly { label: string; value: string }[]): string {
  const body = rows
    .map((r, i) => {
      const top = i ? 1 : 0;
      return `<tr><td class="hm-line hm-text" style="padding:15px 18px;border-top:${top}px solid ${LIGHT.line};color:${LIGHT.text};font:600 16px/1.3 ${FONT};">${escapeHtml(r.label)}</td><td align="right" class="hm-line hm-sub" style="padding:15px 18px;border-top:${top}px solid ${LIGHT.line};color:${LIGHT.sub};font:400 14px/1.3 ${FONT};">${escapeHtml(r.value)}</td></tr>`;
    })
    .join("");
  return row(
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="hm-tile" style="background:${LIGHT.tile};border:1px solid ${LIGHT.line};border-radius:16px;border-collapse:separate;">${body}</table>`,
    "24px 40px 0",
  );
}

/** The one button: full width on a phone. */
export function buttonRow(label: string, href: string): string {
  return row(
    `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="hm-full"><tr><td align="center" class="hm-btn" style="background:${LIGHT.button};border-radius:14px;"><a href="${escapeHtml(href)}" class="hm-btntext" style="display:block;padding:16px 28px;color:${LIGHT.buttonText};text-decoration:none;font:600 16px/1.2 ${FONT};">${escapeHtml(label)}</a></td></tr></table>`,
    "26px 40px 0",
  );
}

/** The main text colour, for a link inside small print (the dark style overrides it). */
export const linkColor = LIGHT.text;

/** Small print under the button. `html` must already be escaped. */
export function noteRowHtml(html: string): string {
  return row(`<div class="hm-sub" style="color:${LIGHT.sub};font:400 14px/1.55 ${FONT};">${html}</div>`, "22px 40px 0");
}

export type FrameInput = {
  subject: string;
  /** The rows between the band and the footer, built by the functions above. */
  bodyHtml: string;
  footer: string;
  /** A "Change this" link after the footer line. */
  changeHref?: string;
};

/** The whole document. */
export function emailFrame({ subject, bodyHtml, footer, changeHref }: FrameInput): string {
  const change = changeHref ? ` <a href="${escapeHtml(changeHref)}" class="hm-sub" style="color:${LIGHT.sub};">Change this</a>` : "";
  return `<!doctype html>
<html lang="en" dir="ltr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>${escapeHtml(defuseLinks(subject))}</title>
<style>@media (prefers-color-scheme:dark){${darkCss}}</style>
<style>@media (max-width:480px){${narrowCss}}</style>
</head>
<body class="hm-bg" style="margin:0;padding:0;background:${LIGHT.bg};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="hm-bg" style="background:${LIGHT.bg};">
<tr><td align="center" class="hm-outer" style="padding:32px 12px 40px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="hm-card" style="max-width:600px;background:${LIGHT.card};border:1px solid ${LIGHT.line};border-radius:20px;border-collapse:separate;overflow:hidden;text-align:left;">
<tr><td bgcolor="#000000" style="background:#000000;border-radius:19px 19px 0 0;font-size:0;line-height:0;"><img src="${escapeHtml(emailBandUrl())}" width="600" alt="${escapeHtml(appConfig.name)}" style="display:block;width:100%;height:auto;border:0;border-radius:19px 19px 0 0;color:#F0F0F0;font:600 38px/2.6 ${FONT};letter-spacing:-0.03em;text-indent:32px;"></td></tr>
${bodyHtml}
<tr><td class="hm-pad" style="padding:32px 40px 24px;"><div class="hm-line hm-sub" style="border-top:1px solid ${LIGHT.line};padding-top:18px;color:${LIGHT.sub};font:400 13px/1.6 ${FONT};">${escapeHtml(footer)}${change}</div></td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}
