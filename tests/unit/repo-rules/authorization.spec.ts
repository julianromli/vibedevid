import { describe, expect, it } from "vite-plus/test";
import type { ActionFn } from "./action-graph";
import { actionFunctions, firstOffset } from "./action-graph";
import { findMatches, listFiles, readRepoFile, TS_FILE } from "./source-files";

/**
 * Authorization is enforced in TypeScript, not by the database (there is no
 * RLS). These checks are static: they prove a guard runs before the first
 * write, not that the guard picks the right role or owner. Ownership stays a
 * per-action concern covered by each action's own spec.
 */

/** A call that rejects anonymous callers, or an explicit session check. */
const GUARD =
  /\b(?:requireUser|requireCurrentUser|requireAdmin|requireAdminOrModerator|requireAdminOrModeratorUser|requireAdminUser|requireStaffUser)\s*\(|if\s*\(\s*!\s*session(?:\?\.user|\.user)?\s*\)/u;
const ADMIN_GUARD =
  /\b(?:requireAdmin|requireAdminOrModerator|requireAdminOrModeratorUser|requireAdminUser|requireStaffUser)\s*\(/u;
const DB_WRITE = /\.(?:insert|update|delete)\s*\(|\binsertWithUniqueSlug\s*\(/u;
/** `const x = ... mutationBlockReason(...); if (x) { return | throw`. */
const SUSPENSION_ENFORCED =
  /\b(?<v>\w+)\s*=[^;]*?\bmutationBlockReason\s*\([^;]*;\s*if\s*\(\s*\k<v>\s*\)\s*\{?\s*(?:return|throw)\b/u;

/**
 * Exported actions that write without a signed-in user, on purpose. Each one
 * names the abuse guard that must run before its first write.
 */
const PUBLIC_WRITE_ACTIONS: Record<string, { reason: string; guard: RegExp }> =
  {
    "lib/actions/testimonials.ts#submitTestimonial": {
      reason: "anonymous testimonials",
      guard: /\bTESTIMONIAL_RATE_LIMIT\b/u,
    },
    "lib/actions/testimonials.ts#submitTestimonialFromFormData": {
      reason: "form wrapper around submitTestimonial",
      guard: /\bsubmitTestimonial\s*\(/u,
    },
    "lib/actions/comments.ts#createComment": {
      reason:
        "guests may comment on projects; members get the suspension check",
      guard: /\bguestCommentBlockReason\s*\(/u,
    },
    "lib/actions/blog.ts#incrementBlogPostViews": {
      reason: "view counter; one row per session per day",
      // recordView (lib/server/views.ts) inserts with onConflictDoNothing.
      guard: /\brecordView\s*\(/u,
    },
  };

/**
 * Member writes that skip the suspended-account check, on purpose. Every other
 * member write must call mutationBlockReason (lib/server/account-status.ts)
 * and return or throw on its result before writing.
 */
const SUSPENSION_EXEMPT: Record<string, string> = {
  "lib/actions/onboarding.ts#claimUsername":
    "first-run username claim; suspended accounts have no public profile",
  "lib/actions/blog.ts#deleteBlogPost":
    "predates the rule; removing content is allowed while suspended (deleteProject is not, review)",
};

const actionFiles = listFiles(["lib/actions"], TS_FILE).filter(
  (f) => !(f.endsWith(".functions.ts") || f.endsWith("schemas.ts"))
);

/** Exported actions that write, with the offset of their first write. */
function* writingActions(): Generator<{
  id: string;
  fns: Map<string, ActionFn>;
  name: string;
  write: number;
}> {
  for (const file of actionFiles) {
    const fns = actionFunctions(file);
    for (const [name, fn] of fns) {
      const write = firstOffset(fns, name, DB_WRITE);
      if (fn.exported && Number.isFinite(write)) {
        yield { id: `${file}#${name}`, fns, name, write };
      }
    }
  }
}

const USE_CLIENT = /^["']use client["']/mu;
const DB_IMPORT =
  /from\s+["'](?:@\/lib\/db(?:\/[^"']*)?|drizzle-orm[^"']*|postgres)["']/gu;
const SUPABASE_BYPASS =
  /SUPABASE_SERVICE_ROLE_KEY|@supabase\/(?:supabase-js|ssr)/gu;

describe("authorization rules", () => {
  it("every exported action guards the caller before its first write", () => {
    const unguarded: string[] = [];
    for (const { id, fns, name, write } of writingActions()) {
      if (
        !(id in PUBLIC_WRITE_ACTIONS) &&
        firstOffset(fns, name, GUARD) > write
      ) {
        unguarded.push(id);
      }
    }
    // Fix: call requireUser() / requireStaffUser() / requireAdmin()
    // (lib/server/auth.ts), or `if (!session?.user) return ...`, before the
    // write. Only a deliberately anonymous write belongs in
    // PUBLIC_WRITE_ACTIONS, with its abuse guard named.
    expect(unguarded).toEqual([]);
  });

  it("every public write runs its named abuse guard", () => {
    const missing: string[] = [];
    for (const [id, { guard }] of Object.entries(PUBLIC_WRITE_ACTIONS)) {
      const [file, name] = id.split("#") as [string, string];
      // Presence, not order: a dedupe guard (onConflictDoNothing) is part
      // of the write chain itself.
      if (!Number.isFinite(firstOffset(actionFunctions(file), name, guard))) {
        missing.push(id);
      }
    }
    expect(missing).toEqual([]);
  });

  it("every member write rejects suspended accounts before writing", () => {
    // Recurring miss in the 2026-12 agent eval: new member actions forgot it.
    const missing: string[] = [];
    for (const { id, fns, name, write } of writingActions()) {
      if (
        id in PUBLIC_WRITE_ACTIONS ||
        id in SUSPENSION_EXEMPT ||
        firstOffset(fns, name, ADMIN_GUARD) <= write
      ) {
        continue;
      }
      if (firstOffset(fns, name, SUSPENSION_ENFORCED) > write) {
        missing.push(id);
      }
    }
    // Fix: after resolving the user, and before the write:
    //   const blocked = await mutationBlockReason(user.id);
    //   if (blocked) return { success: false, error: blocked };
    expect(missing).toEqual([]);
  });

  it("keeps the allowlists free of stale entries", () => {
    for (const id of [
      ...Object.keys(PUBLIC_WRITE_ACTIONS),
      ...Object.keys(SUSPENSION_EXEMPT),
    ]) {
      const [file, name] = id.split("#") as [string, string];
      expect(actionFunctions(file).has(name), id).toBe(true);
    }
  });

  it("client code never imports the database layer", () => {
    // Browser code reaches data only through createServerFn or API routes.
    const clientFiles = listFiles(
      ["app", "components", "hooks", "lib"],
      TS_FILE
    ).filter(
      (f) =>
        f.startsWith("components/") ||
        f.startsWith("hooks/") ||
        USE_CLIENT.test(readRepoFile(f))
    );
    expect(findMatches(clientFiles, DB_IMPORT)).toEqual([]);
  });

  it("has no service-role or Supabase client bypass", () => {
    const files = listFiles(["app", "components", "hooks", "lib"], TS_FILE);
    expect(findMatches(files, SUPABASE_BYPASS)).toEqual([]);
  });
});
