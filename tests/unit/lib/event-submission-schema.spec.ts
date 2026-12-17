import { describe, expect, it } from "vite-plus/test";
import { EventSubmissionSchema } from "@/lib/actions/events.functions";

const valid = {
  name: "AI Workshop Jakarta",
  slug: "ai-workshop-jakarta",
  date: "2027-01-15",
  time: "19:00",
  locationType: "offline",
  locationDetail: "Jakarta",
  description: "Hands-on workshop",
  organizer: "VibeDev ID",
  registrationUrl: "https://example.com/register",
  coverImage: "https://utfs.io/f/cover.webp",
  category: "workshop",
  status: "upcoming",
  approved: false,
  submittedBy: "user-1",
};

describe("EventSubmissionSchema", () => {
  it("accepts a valid payload", () => {
    expect(EventSubmissionSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["date format", { date: "15/01/2027" }],
    ["time format", { time: "7pm" }],
    ["location type", { locationType: "moon" }],
    ["category", { category: "party" }],
    ["status", { status: "cancelled" }],
    ["non-http registration url", { registrationUrl: "javascript:alert(1)" }],
    ["empty cover image", { coverImage: "" }],
    ["long name", { name: "x".repeat(201) }],
    ["long description", { description: "x".repeat(5001) }],
    ["long location detail", { locationDetail: "x".repeat(301) }],
    ["long organizer", { organizer: "x".repeat(201) }],
    ["long slug", { slug: "x".repeat(101) }],
  ])("rejects a bad %s", (_label, patch) => {
    expect(
      EventSubmissionSchema.safeParse({ ...valid, ...patch }).success
    ).toBe(false);
  });
});
