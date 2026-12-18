import ts from "typescript";
import { describe, expect, it } from "vite-plus/test";
import { findMatches, listFiles, readRepoFile, TS_FILE } from "./source-files";

/**
 * Authorization is enforced in TypeScript, not by the database (there is no
 * RLS). These checks replace the prose rules that used to live in
 * docs/security/authorization.md.
 */

const GUARD_CALL =
  /\b(?:requireUser|requireCurrentUser|requireAdmin|requireAdminOrModeratorUser|getServerSession)\s*\(/u;
const DB_WRITE = /\.(?:insert|update|delete)\s*\(|\binsertWithUniqueSlug\s*\(/u;

/**
 * Exported actions that write without a signed-in user, on purpose. Each one
 * needs its own abuse guard (rate limit, captcha, hashing) instead.
 */
const PUBLIC_WRITE_ACTIONS: Record<string, string> = {
  "lib/actions/testimonials.ts#submitTestimonial":
    "anonymous testimonials; rate-limited by hashed client IP",
  "lib/actions/testimonials.ts#submitTestimonialFromFormData":
    "form wrapper around submitTestimonial",
};

const ADMIN_GUARD =
  /\b(?:requireAdmin|requireAdminOrModerator|requireAdminOrModeratorUser)\s*\(/u;
const SUSPENSION_CHECK = /\bmutationBlockReason\s*\(/u;

/**
 * Member writes that skip the suspended-account check, on purpose. Every other
 * member write must call mutationBlockReason (lib/server/account-status.ts).
 */
const SUSPENSION_EXEMPT: Record<string, string> = {
  "lib/actions/blog.ts#incrementBlogPostViews": "view counter, not content",
  "lib/actions/onboarding.ts#claimUsername":
    "first-run username claim; suspended accounts have no public profile",
  "lib/actions/blog.ts#deleteBlogPost":
    "predates the rule; removing content is allowed while suspended (deleteProject is not, review)",
};

interface FnInfo {
  body: string;
  exported: boolean;
}

function topLevelFunctions(file: string): Map<string, FnInfo> {
  const sf = ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true
  );
  const fns = new Map<string, FnInfo>();
  const isExported = (node: ts.Node) =>
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some(
      (m) => m.kind === ts.SyntaxKind.ExportKeyword
    );
  for (const node of sf.statements) {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      fns.set(node.name.text, {
        body: node.body.getText(sf),
        exported: isExported(node),
      });
    }
    if (ts.isVariableStatement(node)) {
      for (const decl of node.declarationList.declarations) {
        const init = decl.initializer;
        if (
          ts.isIdentifier(decl.name) &&
          init &&
          (ts.isArrowFunction(init) || ts.isFunctionExpression(init))
        ) {
          fns.set(decl.name.text, {
            body: init.getText(sf),
            exported: isExported(node),
          });
        }
      }
    }
  }
  return fns;
}

/** Does `name` (or a same-file function it calls) match `re`? */
function reaches(
  fns: Map<string, FnInfo>,
  name: string,
  re: RegExp,
  seen = new Set<string>()
): boolean {
  const fn = fns.get(name);
  if (!fn || seen.has(name)) {
    return false;
  }
  seen.add(name);
  if (re.test(fn.body)) {
    return true;
  }
  for (const other of fns.keys()) {
    if (
      other !== name &&
      new RegExp(`\\b${other}\\s*\\(`, "u").test(fn.body) &&
      reaches(fns, other, re, seen)
    ) {
      return true;
    }
  }
  return false;
}

const USE_CLIENT = /^["']use client["']/mu;
const DB_IMPORT =
  /from\s+["'](?:@\/lib\/db(?:\/[^"']*)?|drizzle-orm[^"']*|postgres)["']/gu;
const SUPABASE_BYPASS =
  /SUPABASE_SERVICE_ROLE_KEY|@supabase\/(?:supabase-js|ssr)/gu;

const actionFiles = listFiles(["lib/actions"], /\.ts$/u).filter(
  (f) => !(f.endsWith(".functions.ts") || f.endsWith("schemas.ts"))
);

describe("authorization rules", () => {
  it("every exported action that writes to the database calls an auth guard", () => {
    const unguarded: string[] = [];
    for (const file of actionFiles) {
      const fns = topLevelFunctions(file);
      for (const [name, fn] of fns) {
        const id = `${file}#${name}`;
        if (
          fn.exported &&
          !(id in PUBLIC_WRITE_ACTIONS) &&
          reaches(fns, name, DB_WRITE) &&
          !reaches(fns, name, GUARD_CALL)
        ) {
          unguarded.push(id);
        }
      }
    }
    // Fix: call requireUser() / requireAdminOrModeratorUser() / requireAdmin()
    // (lib/server/auth.ts) before the write. Only a deliberately anonymous
    // write belongs in PUBLIC_WRITE_ACTIONS, with its abuse guard named.
    expect(unguarded).toEqual([]);
  });

  it("every member write blocks suspended accounts", () => {
    // Recurring miss in the 2026-12 agent eval: new member actions forgot it.
    const missing: string[] = [];
    for (const file of actionFiles) {
      const fns = topLevelFunctions(file);
      for (const [name, fn] of fns) {
        const id = `${file}#${name}`;
        if (
          fn.exported &&
          !(id in PUBLIC_WRITE_ACTIONS) &&
          !(id in SUSPENSION_EXEMPT) &&
          reaches(fns, name, DB_WRITE) &&
          !reaches(fns, name, ADMIN_GUARD) &&
          !reaches(fns, name, SUSPENSION_CHECK)
        ) {
          missing.push(id);
        }
      }
    }
    // Fix: after resolving the user, return early when
    // `await mutationBlockReason(user.id)` gives a message.
    expect(missing).toEqual([]);
  });

  it("keeps the allowlists free of stale entries", () => {
    for (const id of [
      ...Object.keys(PUBLIC_WRITE_ACTIONS),
      ...Object.keys(SUSPENSION_EXEMPT),
    ]) {
      const [file, name] = id.split("#") as [string, string];
      expect(topLevelFunctions(file).has(name), id).toBe(true);
    }
  });

  it("client code never imports the database layer", () => {
    // Browser code reaches data only through createServerFn or API routes.
    const clientFiles = listFiles(
      ["app", "components", "hooks", "lib"],
      TS_FILE
    ).filter((f) => {
      const src = readRepoFile(f);
      return (
        f.startsWith("components/") ||
        f.startsWith("hooks/") ||
        USE_CLIENT.test(src)
      );
    });
    expect(findMatches(clientFiles, DB_IMPORT)).toEqual([]);
  });

  it("has no service-role or Supabase client bypass", () => {
    const files = listFiles(["app", "components", "hooks", "lib"], TS_FILE);
    expect(findMatches(files, SUPABASE_BYPASS)).toEqual([]);
  });
});
