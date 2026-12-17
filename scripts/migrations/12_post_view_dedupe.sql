-- One blog post view per browser session per calendar day.
-- incrementBlogPostViews treats a unique violation as "already counted".
-- Post view counts are computed from these rows (posts.view_count is unused).
-- Idempotent. Apply with `bun run migrate:schema`.

-- Drop existing duplicates first, keeping the earliest row per
-- (post_id, session_id, view_date), so the unique index can be built.
DELETE FROM views v
USING (
  SELECT id,
    row_number() OVER (
      PARTITION BY post_id, session_id, view_date
      ORDER BY created_at ASC NULLS LAST, id ASC
    ) AS rn
  FROM views
  WHERE post_id IS NOT NULL AND session_id IS NOT NULL
) d
WHERE v.id = d.id AND d.rn > 1;

CREATE UNIQUE INDEX IF NOT EXISTS views_post_session_day_uidx
  ON views (post_id, session_id, view_date)
  WHERE post_id IS NOT NULL AND session_id IS NOT NULL;
