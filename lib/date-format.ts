// Pure date display helpers. Client and server both import this module.

/**
 * Dates render on the server and again in the browser. A fixed time zone
 * makes both produce the same text whatever zone either runs in. The site is
 * an Indonesian community, so dates read in Jakarta time.
 */
export const DISPLAY_TIME_ZONE = "Asia/Jakarta";

/** Format a date in the app locale, e.g. "15 Februari 2025" or "February 15, 2025". */
export function formatDisplayDate(
  value: string | Date,
  locale: string,
  dateStyle: "long" | "medium" = "long"
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle,
    timeZone: DISPLAY_TIME_ZONE,
  }).format(new Date(value));
}
