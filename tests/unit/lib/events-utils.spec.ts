import { describe, expect, it } from "vite-plus/test";
import {
  applyFilters,
  formatEventDateRange,
  formatEventTime,
} from "@/lib/events-utils";
import type { AIEvent } from "@/types/events";

function makeEvent(
  overrides: Partial<AIEvent> & Pick<AIEvent, "id" | "date" | "time">
): AIEvent {
  return {
    slug: overrides.id,
    name: overrides.id,
    locationType: "offline",
    locationDetail: "Jakarta",
    description: "Community event",
    organizer: "VibeDev ID",
    registrationUrl: "https://example.com/register",
    coverImage: "",
    category: "workshop",
    status: "upcoming",
    ...overrides,
  };
}

const earlierUpcoming = makeEvent({
  id: "earlier-upcoming",
  date: "2030-01-15",
  time: "09:00",
  status: "upcoming",
});

const laterUpcoming = makeEvent({
  id: "later-upcoming",
  date: "2030-06-20",
  time: "18:00",
  status: "upcoming",
});

const pastEvent = makeEvent({
  id: "past-event",
  date: "2020-01-01",
  time: "10:00",
  status: "past",
});

describe("applyFilters — sort", () => {
  it("keeps upcoming events ahead of past events for nearest sort", () => {
    const result = applyFilters([pastEvent, laterUpcoming, earlierUpcoming], {
      sort: "nearest",
    });

    expect(result.map((event) => event.id)).toEqual([
      "earlier-upcoming",
      "later-upcoming",
      "past-event",
    ]);
  });

  it("orders by calendar date then time descending for latest sort", () => {
    const sameDayMorning = makeEvent({
      id: "same-day-morning",
      date: "2030-06-20",
      time: "08:00",
      status: "upcoming",
    });

    const result = applyFilters(
      [earlierUpcoming, sameDayMorning, laterUpcoming, pastEvent],
      {
        sort: "latest",
      }
    );

    expect(result.map((event) => event.id)).toEqual([
      "later-upcoming",
      "same-day-morning",
      "earlier-upcoming",
      "past-event",
    ]);
  });
});

describe("applyFilters — filters", () => {
  const online = makeEvent({
    id: "online-meetup",
    date: "2030-03-01",
    time: "19:00",
    category: "meetup",
    locationType: "online",
  });

  it("keeps only events matching category and location", () => {
    const events = [earlierUpcoming, online, laterUpcoming];

    expect(
      applyFilters(events, { category: "meetup" }).map((e) => e.id)
    ).toEqual(["online-meetup"]);
    expect(
      applyFilters(events, { locationType: "offline", sort: "latest" }).map(
        (e) => e.id
      )
    ).toEqual(["later-upcoming", "earlier-upcoming"]);
    expect(
      applyFilters(events, { category: "All", locationType: "All" })
    ).toHaveLength(3);
  });
});

describe("formatEventDateRange", () => {
  it("formats a single start in the given locale", () => {
    const text = formatEventDateRange(
      { date: "2030-01-15", time: "09:00" },
      "en"
    );
    expect(text).toContain("Jan 15, 2030");
    expect(text).toContain("9:00");
  });

  it("formats a same-day range once with both times", () => {
    const text = formatEventDateRange(
      { date: "2030-01-15", time: "09:00", endTime: "17:30:00" },
      "en"
    );
    expect(text.match(/2030/gu)).toHaveLength(1);
    expect(text).toContain("5:30");
  });

  it("falls back to the raw values when they do not parse", () => {
    expect(
      formatEventDateRange({ date: "soon", time: "09:00 - 1 Mar" }, "id")
    ).toBe("soon, 09:00 - 1 Mar");
  });
});

describe("formatEventTime", () => {
  it("drops the seconds from a database time", () => {
    expect(formatEventTime("18:30:00")).toBe("18:30");
    expect(formatEventTime("9:05:00.000")).toBe("09:05");
    expect(formatEventTime("18:30")).toBe("18:30");
  });

  it("shows only the time from an older 'time - date' value", () => {
    expect(formatEventTime("09:00:00 - 1 Mar 2025")).toBe("09:00");
  });

  it("shows text that is not a clock time as it is", () => {
    expect(formatEventTime(" TBA ")).toBe("TBA");
  });
});
