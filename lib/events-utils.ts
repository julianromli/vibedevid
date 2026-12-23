import { DISPLAY_TIME_ZONE } from "@/lib/date-format";
import type { AIEvent, EventCategory, EventLocationType } from "@/types/events";

/**
 * Event date and time columns hold Jakarta wall-clock values. Jakarta has no
 * daylight saving, so the offset is fixed.
 */
function toEventInstant(date: string, time: string): Date {
  return new Date(`${date}T${time}+07:00`);
}

const CLOCK_TIME_PATTERN =
  /^(?<hours>\d{1,2}):(?<minutes>\d{2})(?::\d{2}(?:\.\d+)?)?$/u;

/**
 * An event time column for display, without seconds: "18:30:00" → "18:30".
 * Older rows may hold "09:00 - 1 Mar 2025": only the time before " - " is
 * shown. Text that is not a clock time is shown as it is.
 */
export function formatEventTime(time: string): string {
  const [timePart = ""] = time.split(" - ");
  const trimmed = timePart.trim();
  const clock = CLOCK_TIME_PATTERN.exec(trimmed)?.groups;
  return clock?.hours && clock.minutes
    ? `${clock.hours.padStart(2, "0")}:${clock.minutes}`
    : trimmed;
}

/**
 * Event date and time for display, e.g. "15 Feb 2025, 09.00" or, when the
 * event has an end, "15 Feb 2025, 09.00–18.00" or "15 Feb 2025, 09.00 – 16
 * Feb 2025, 18.00". Falls back to the raw values when they do not parse.
 */
export function formatEventDateRange(
  event: Pick<AIEvent, "date" | "time" | "endDate" | "endTime">,
  locale: string
): string {
  const start = toEventInstant(event.date, event.time);
  if (Number.isNaN(start.getTime())) {
    return `${event.date}, ${event.time}`;
  }

  const format = new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: DISPLAY_TIME_ZONE,
  });
  const end =
    event.endDate || event.endTime
      ? toEventInstant(event.endDate ?? event.date, event.endTime ?? event.time)
      : null;

  if (!end || Number.isNaN(end.getTime()) || end <= start) {
    return format.format(start);
  }
  return format.formatRange(start, end);
}

export interface EventFilters {
  category?: EventCategory | "All";
  locationType?: EventLocationType | "All";
  sort?: "nearest" | "latest";
}

function matchesFilters(event: AIEvent, filters: EventFilters): boolean {
  const { category, locationType } = filters;
  return (
    (!category || category === "All" || event.category === category) &&
    (!locationType ||
      locationType === "All" ||
      event.locationType === locationType)
  );
}

/**
 * "latest": newest calendar date first, then latest time.
 * "nearest": upcoming and ongoing events before past ones, each group ordered
 * by distance from now.
 */
function compareEvents(
  sort: EventFilters["sort"],
  now: number
): (a: AIEvent, b: AIEvent) => number {
  if (sort === "latest") {
    return (a, b) =>
      b.date.localeCompare(a.date) || b.time.localeCompare(a.time);
  }
  return (a, b) => {
    const aPast = a.status === "past";
    const bPast = b.status === "past";
    if (aPast !== bPast) {
      return aPast ? 1 : -1;
    }
    const distanceA = Math.abs(new Date(a.date).getTime() - now);
    const distanceB = Math.abs(new Date(b.date).getTime() - now);
    return distanceA - distanceB;
  };
}

/** Filter by category and location, then sort ("nearest" by default). */
export function applyFilters(
  events: AIEvent[],
  filters: EventFilters
): AIEvent[] {
  return events
    .filter((event) => matchesFilters(event, filters))
    .sort(compareEvents(filters.sort, Date.now()));
}
