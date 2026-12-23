// Pure slug helpers. No DB imports: client code imports this module.

const NON_SLUG_CHARS_PATTERN = /[^a-z0-9\s]/gu;
const WHITESPACE_PATTERN = /\s+/gu;
const EDGE_HYPHENS_PATTERN = /^-+|-+$/gu;
const TRAILING_HYPHENS_PATTERN = /-+$/gu;
const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const COMBINING_MARKS_PATTERN = /\p{M}/gu;
const SPECIAL_LATIN_PATTERN = /[ßæœøđðłþı]/gu;
// Latin letters that do not decompose into a base letter plus a mark.
const SPECIAL_LATIN: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  đ: "d",
  ð: "d",
  ł: "l",
  þ: "th",
  ı: "i",
};

/** "Ünïcode Straße" → "unicode strasse". Other scripts are left as they are. */
function transliterateLatin(input: string): string {
  return input
    .normalize("NFKD")
    .replace(COMBINING_MARKS_PATTERN, "")
    .replace(SPECIAL_LATIN_PATTERN, (char) => SPECIAL_LATIN[char] ?? "");
}

export function slugifyTitle(input: string, maxLen = 80): string {
  let base = transliterateLatin(input.trim().toLowerCase());
  base = base.replace(NON_SLUG_CHARS_PATTERN, "");
  base = base.replace(WHITESPACE_PATTERN, "-");
  base = base.replace(EDGE_HYPHENS_PATTERN, "");

  if (base.length > maxLen) {
    base = base.slice(0, maxLen).replace(TRAILING_HYPHENS_PATTERN, "");
  }

  return base || "project";
}

/**
 * True when a postgres error is a unique-constraint violation (code 23505).
 * drizzle-orm wraps driver errors in `DrizzleQueryError`, with the postgres
 * error on `.cause`, so check both.
 */
export function isPgUniqueViolation(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const { code, cause } = error as { code?: unknown; cause?: unknown };
  if (code === "23505") {
    return true;
  }
  return (
    typeof cause === "object" &&
    cause !== null &&
    (cause as { code?: unknown }).code === "23505"
  );
}

/**
 * Insert with unique-slug retry: try `baseSlug`, then suffixed candidates
 * (`base-2`, `base-3`, …), bounded by `maxAttempts`. The first successful
 * insert wins; the base attempt is the uniqueness check — no separate
 * pre-check SELECT whose race the insert then has to re-cover.
 */
export async function insertWithUniqueSlug<T>(
  baseSlug: string,
  insert: (slug: string) => Promise<T>,
  options: {
    maxAttempts?: number;
    isSlugConflict?: (error: unknown) => boolean;
  } = {}
): Promise<{ slug: string; result: T }> {
  const maxAttempts = options.maxAttempts ?? 100;
  const isSlugConflict = options.isSlugConflict ?? isPgUniqueViolation;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const slug = attempt === 1 ? baseSlug : `${baseSlug}-${attempt}`;

    try {
      // biome-ignore lint/performance/noAwaitInLoops: slug candidates are tried one at a time; the next is only needed if this insert conflicts
      return { slug, result: await insert(slug) };
    } catch (error) {
      if (!isSlugConflict(error) || attempt === maxAttempts) {
        throw error;
      }
    }
  }

  throw new Error(`Slug uniqueness exhausted after ${maxAttempts} attempts`);
}

export function isValidSlug(slug: string): boolean {
  return SLUG_PATTERN.test(slug) && slug.length > 0 && slug.length <= 100;
}
