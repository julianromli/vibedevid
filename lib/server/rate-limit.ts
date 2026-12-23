import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { rateLimitBuckets } from "@/lib/db/schema";

interface BucketState {
  count: number;
  windowStart: number;
}

const memoryBuckets = new Map<string, BucketState>();

export function resetRateLimitMemoryForTests(): void {
  memoryBuckets.clear();
}

interface WindowedLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

function consumeMemory(
  bucket: string,
  limit: number,
  windowMs: number,
  now: number
): WindowedLimitResult {
  const current = memoryBuckets.get(bucket);
  if (!current || now >= current.windowStart + windowMs) {
    memoryBuckets.set(bucket, { count: 1, windowStart: now });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  current.count += 1;
  if (current.count <= limit) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  return {
    allowed: false,
    retryAfterSeconds: Math.max(
      1,
      Math.ceil((current.windowStart + windowMs - now) / 1000)
    ),
  };
}

async function consumeDatabase(
  bucket: string,
  limit: number,
  windowMs: number,
  now: number
): Promise<WindowedLimitResult> {
  const nowDate = new Date(now);
  // Raw `sql` params bypass the column's Date mapping, and postgres-js
  // rejects a Date there (ERR_INVALID_ARG_TYPE), which silently sent every
  // call to the per-isolate memory fallback. Bind an ISO string instead.
  const nowParam = sql`${nowDate.toISOString()}::timestamptz`;
  const windowSeconds = windowMs / 1000;
  const expired = sql`${rateLimitBuckets.windowStart} + make_interval(secs => ${windowSeconds}) <= ${nowParam}`;
  const [row] = await getDb()
    .insert(rateLimitBuckets)
    .values({ bucket, count: 1, windowStart: nowDate })
    .onConflictDoUpdate({
      target: rateLimitBuckets.bucket,
      set: {
        count: sql`CASE WHEN ${expired} THEN 1 ELSE ${rateLimitBuckets.count} + 1 END`,
        windowStart: sql`CASE WHEN ${expired} THEN ${nowParam} ELSE ${rateLimitBuckets.windowStart} END`,
      },
    })
    .returning({
      count: rateLimitBuckets.count,
      windowStart: rateLimitBuckets.windowStart,
    });

  if (!row) {
    return { allowed: true, retryAfterSeconds: 0 };
  }
  const windowStartMs = new Date(row.windowStart).getTime();
  return {
    allowed: row.count <= limit,
    retryAfterSeconds:
      row.count <= limit
        ? 0
        : Math.max(1, Math.ceil((windowStartMs + windowMs - now) / 1000)),
  };
}

/**
 * Window starts at the first hit (not at a clock boundary), so a 60s
 * cooldown really lasts 60s. Returns the seconds left when blocked.
 * Uses one atomic upsert on `rate_limit_buckets`. If that query fails
 * (migration not applied, or the database is down), falls back to memory in
 * this isolate.
 */
export async function consumeWindowedRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): Promise<WindowedLimitResult> {
  try {
    return await consumeDatabase(bucket, limit, windowMs, now);
  } catch (error) {
    console.warn(
      "Rate limit store unavailable; using in-memory fallback:",
      error
    );
    return consumeMemory(bucket, limit, windowMs, now);
  }
}

/** `consumeWindowedRateLimit` for callers that only need allowed/blocked. */
export async function consumeRateLimit(
  bucket: string,
  limit: number,
  windowMs: number,
  now = Date.now()
): Promise<boolean> {
  return (await consumeWindowedRateLimit(bucket, limit, windowMs, now)).allowed;
}

export function clientIpFromHeaders(headers: Headers): string {
  const cloudflare = headers.get("cf-connecting-ip")?.trim();
  if (cloudflare) {
    return cloudflare;
  }
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}
