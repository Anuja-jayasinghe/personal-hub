/**
 * Geist is used for interface text and titles; Geist Mono is reserved for dates and measurements.
 * next/font downloads and serves the fonts with the app, without browser requests to Google.
 */
import { Geist, Geist_Mono, Saira_Semi_Condensed } from "next/font/google";

export const brandSans = Geist({
  variable: "--font-brand-sans",
  subsets: ["latin"],
});

export const brandMono = Geist_Mono({
  variable: "--font-brand-mono",
  subsets: ["latin"],
});

export const brandDisplay = brandSans;

/**
 * Saira Semi Condensed: only the number plate on the vehicle card (C130). The real plate uses FE-Schrift,
 * which is not free to use; this is the closest free face. Not a variable font, so one weight.
 */
export const plateFont = Saira_Semi_Condensed({
  variable: "--font-brand-plate",
  subsets: ["latin"],
  weight: "600",
});

/** Class names to put on <html> so every font CSS variable is defined. */
export const fontVariables = `${brandSans.variable} ${brandMono.variable} ${brandDisplay.variable} ${plateFont.variable}`;
