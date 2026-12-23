/**
 * IMPORTANT-1: Zod schemas for admin action input validation
 * These schemas ensure type safety and prevent invalid data from reaching the database
 */

import { z } from "zod";
import { normalizeProjectWebsiteUrl } from "../../project-url";

// Page size constant
export const DEFAULT_PAGE_SIZE = 20;

// Project ID validation - must be a positive integer
export const ProjectIdSchema = z
  .number()
  .int()
  .positive("Project ID must be a positive integer");

// Post ID validation - UUID format
export const PostIdSchema = z.string().uuid("Invalid post ID format");

// User ID validation. Legacy migrated users have UUIDs, better-auth signups get
// 32-char alphanumeric IDs, and local seed users use short ids like
// "seed-admin", so a UUID or fixed-length check would reject real users.
export const UserIdSchema = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/u, "Invalid user ID format");

// Report ID validation - UUID format
export const ReportIdSchema = z.string().uuid("Invalid report ID format");

// Tag ID validation - UUID format
export const TagIdSchema = z.string().uuid("Invalid tag ID format");

// Role validation - must be 0, 1, or 2
export const RoleSchema = z
  .number()
  .int()
  .min(0)
  .max(2, "Role must be 0 (admin), 1 (moderator), or 2 (user)");

// Project update validation
function normalizeOptionalWebsiteUrl(
  value: string | null | undefined,
  ctx: z.RefinementCtx
): string | null | undefined | typeof z.NEVER {
  if (value === undefined || value === null) {
    return value;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const normalized = normalizeProjectWebsiteUrl(trimmed);
  if (!normalized) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Enter a valid website URL",
    });
    return z.NEVER;
  }

  return normalized;
}

export const ProjectUpdateSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  category: z.string().optional(),
  website_url: z
    .union([z.string(), z.null()])
    .optional()
    .transform(normalizeOptionalWebsiteUrl),
  image_url: z.string().url().optional().nullable(),
  tagline: z.string().max(200).optional().nullable(),
  tags: z.array(z.string()).optional(),
  featured: z.boolean().optional(),
});

// Blog post tags: at most 10 per post, each 1-40 characters after trimming.
// Keep in sync with MAX_TAGS_PER_POST / MAX_TAG_NAME_LENGTH in lib/tags.ts.
export const PostTagsSchema = z
  .array(z.string().trim().min(1).max(40))
  .max(10, "A post can have at most 10 tags");

// Post update validation
// Fields match what adminUpdatePost applies. The admin edit dialog sends ""
// for a cleared cover image and 0 for an unset read time; both become null.
const HTTP_URL_PATTERN = /^https?:\/\//iu;

export const PostUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  excerpt: z.string().max(500).optional().nullable(),
  cover_image: z
    .union([
      z.literal(""),
      z
        .string()
        .url()
        .max(2048)
        .regex(HTTP_URL_PATTERN, "Must be an http(s) URL"),
    ])
    .optional()
    .nullable()
    .transform((value) => (value === "" ? null : value)),
  status: z.enum(["draft", "published", "archived"]).optional(),
  featured: z.boolean().optional(),
  read_time_minutes: z
    .number()
    .int()
    .min(0)
    .max(1000)
    .optional()
    .nullable()
    .transform((value) => (value === 0 ? null : value)),
  content: z.record(z.string(), z.unknown()).optional(),
  tags: PostTagsSchema.optional(),
});

export type PostUpdateInput = z.output<typeof PostUpdateSchema>;

// Tag name validation
export const TagNameSchema = z
  .string()
  .min(1)
  .max(50, "Tag name must be between 1 and 50 characters");

// Report action validation
export const ReportActionSchema = z.enum(["delete", "dismiss", "warn"]);

// Suspension reason validation
export const SuspensionReasonSchema = z
  .string()
  .max(500, "Reason too long")
  .optional();

// Homepage "vibe coding" video (fields fetched from YouTube, then editable)
export const VibeVideoIdSchema = z.string().uuid("Invalid video ID format");

export const VibeVideoInputSchema = z.object({
  title: z.string().trim().min(1).max(300),
  description: z.string().trim().min(1).max(5000),
  thumbnail: z.string().url().max(2048),
  videoId: z.string().trim().min(1).max(64),
  // A date column: "2024-01-15" or a full ISO timestamp. Reject anything
  // Postgres can't read as a date here, so it fails validation, not the insert.
  publishedAt: z
    .string()
    .trim()
    .max(64)
    .refine((value) => !Number.isNaN(Date.parse(value)), "Invalid date"),
  viewCount: z.string().trim().max(32).optional(),
});

export const VibeVideoUpdateSchema = VibeVideoInputSchema.partial().refine(
  (patch) => Object.values(patch).some((value) => value !== undefined),
  "At least one field is required"
);

export type VibeVideoInput = z.output<typeof VibeVideoInputSchema>;
export type VibeVideoUpdate = z.output<typeof VibeVideoUpdateSchema>;
