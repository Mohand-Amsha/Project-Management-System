/** Today's date in the user's own time zone, as the value of <input type="date">: "2026-12-27" */
export function localDateString(d: Date = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/**
 * A picked day as a timestamp. Noon UTC keeps the same calendar day in every
 * time zone, so a decision never shows up a day early or late.
 */
export function decidedAtFromDate(day: string): string {
  return `${day}T12:00:00.000Z`;
}

/** "Dec 27, 2026" (read in UTC to match decidedAtFromDate) */
export function formatDecisionDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}