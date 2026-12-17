import { eq, inArray, or } from "drizzle-orm";
import type { Db } from "@/lib/db";
import { blogPostTags, postTags } from "@/lib/db/schema";

export const MAX_TAGS_PER_POST = 10;
export const MAX_TAG_NAME_LENGTH = 40;
const MAX_TAG_SLUG_LENGTH = 60;

const COMBINING_MARKS_PATTERN = /[\u0300-\u036f]/gu;
const NON_TAG_SLUG_CHARS_PATTERN = /[^a-z0-9]+/gu;
const EDGE_HYPHENS_PATTERN = /^-+|-+$/gu;
const WHITESPACE_PATTERN = /\s+/gu;

/**
 * URL slug for a blog tag: lowercase ASCII letters and digits joined by single
 * hyphens ("Next.js" -> "next-js", "Café" -> "cafe"). Returns "" when nothing
 * usable is left (empty or non-Latin input); callers must skip such tags
 * rather than merge them under a shared fallback slug.
 */
export function tagSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(COMBINING_MARKS_PATTERN, "")
    .toLowerCase()
    .replace(NON_TAG_SLUG_CHARS_PATTERN, "-")
    .replace(EDGE_HYPHENS_PATTERN, "")
    .slice(0, MAX_TAG_SLUG_LENGTH)
    .replace(EDGE_HYPHENS_PATTERN, "");
}

export interface NormalizedTag {
  name: string;
  slug: string;
}

/**
 * Trim and collapse whitespace in each name, drop names without a usable
 * slug, and keep the first name per slug ("React" and "react" are one tag).
 */
export function normalizeTagNames(names: readonly string[]): NormalizedTag[] {
  const bySlug = new Map<string, NormalizedTag>();
  for (const raw of names) {
    const name = raw.trim().replace(WHITESPACE_PATTERN, " ");
    const slug = tagSlug(name);
    if (name && slug && !bySlug.has(slug)) {
      bySlug.set(slug, { name, slug });
    }
  }
  return [...bySlug.values()];
}

/** Drizzle client or transaction handle. */
export type DbExecutor = Pick<Db, "select" | "insert" | "delete">;

/**
 * Replace a post's tag links with `names`. Missing tags are created; an
 * existing tag is reused when either its slug or its (also unique) name
 * matches, so neither unique constraint on `post_tags` can fail the write.
 * Run it inside the same transaction as the post write.
 */
export async function syncTagsForPost(
  db: DbExecutor,
  postId: string,
  names: readonly string[]
): Promise<void> {
  const tags = normalizeTagNames(names);

  await db.delete(blogPostTags).where(eq(blogPostTags.postId, postId));

  if (tags.length === 0) {
    return;
  }

  await db
    .insert(postTags)
    .values(tags.map((tag) => ({ name: tag.name, slug: tag.slug })))
    .onConflictDoNothing();

  const rows = await db
    .select({ id: postTags.id, name: postTags.name, slug: postTags.slug })
    .from(postTags)
    .where(
      or(
        inArray(
          postTags.slug,
          tags.map((tag) => tag.slug)
        ),
        inArray(
          postTags.name,
          tags.map((tag) => tag.name)
        )
      )
    );

  const tagIds = resolveTagIds(tags, rows);
  if (tagIds.length === 0) {
    return;
  }

  await db
    .insert(blogPostTags)
    .values(tagIds.map((tagId) => ({ postId, tagId })))
    .onConflictDoNothing();
}

/**
 * Map each wanted tag to a stored tag id, preferring a slug match over a name
 * match, and drop repeats (two inputs can resolve to the same stored tag).
 */
export function resolveTagIds(
  tags: readonly NormalizedTag[],
  rows: readonly { id: string; name: string; slug: string }[]
): string[] {
  const idBySlug = new Map(rows.map((row) => [row.slug, row.id]));
  const idByName = new Map(rows.map((row) => [row.name, row.id]));
  const ids = new Set<string>();
  for (const tag of tags) {
    const id = idBySlug.get(tag.slug) ?? idByName.get(tag.name);
    if (id) {
      ids.add(id);
    }
  }
  return [...ids];
}
