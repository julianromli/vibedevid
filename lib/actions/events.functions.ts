import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  approveEvent as approveEventAction,
  rejectEvent as rejectEventAction,
  submitEvent as submitEventAction,
} from "@/lib/actions/events";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const TIME_PATTERN = /^\d{2}:\d{2}$/u;
const HTTP_URL_PATTERN = /^https?:\/\//iu;

const httpUrl = z
  .string()
  .trim()
  .url()
  .max(2048)
  .regex(HTTP_URL_PATTERN, "Must be an http(s) URL");

/**
 * Shape of the event submission payload. `status`, `approved` and
 * `submittedBy` are accepted for compatibility with the client form but are
 * ignored: submitEvent always stores status "upcoming", approved false and
 * the signed-in user as submitter.
 */
export const EventSubmissionSchema = z.object({
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().max(100).default(""),
  date: z.string().regex(DATE_PATTERN, "Date must be YYYY-MM-DD"),
  time: z.string().regex(TIME_PATTERN, "Time must be HH:MM"),
  locationType: z.enum(["online", "offline", "hybrid"]),
  locationDetail: z.string().trim().min(1).max(300),
  description: z.string().trim().min(1).max(5000),
  organizer: z.string().trim().min(1).max(200),
  registrationUrl: httpUrl,
  coverImage: httpUrl,
  category: z.enum(["workshop", "meetup", "conference", "hackathon"]),
  status: z.enum(["upcoming", "ongoing", "past"]).default("upcoming"),
  approved: z.boolean().default(false),
  submittedBy: z.string().max(100).default(""),
});

/**
 * Submit a new event for moderation. The payload is schema-checked here; the
 * underlying action re-validates and performs the auth checks.
 */
export const submitEventFn = createServerFn({ method: "POST" })
  .validator(EventSubmissionSchema)
  .handler(async ({ data }) => submitEventAction(data));

const EventIdInput = z.object({ eventId: z.string().uuid() });

export const approveEventFn = createServerFn({ method: "POST" })
  .validator(EventIdInput)
  .handler(async ({ data }) => approveEventAction(data.eventId));

export const rejectEventFn = createServerFn({ method: "POST" })
  .validator(EventIdInput)
  .handler(async ({ data }) => rejectEventAction(data.eventId));
