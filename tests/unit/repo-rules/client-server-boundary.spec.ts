import { describe, expect, it } from "vite-plus/test";
import { listFiles, readRepoFile, TS_FILE } from "./source-files";

/**
 * Browser UI reaches the server only through `createServerFn` modules
 * (`lib/actions/*.functions.ts`). Importing a plain action or `lib/server/*`
 * module as a value pulls `@tanstack/react-start/server` into the browser
 * chunk. tsc and the build both pass, then the page throws
 * "AsyncLocalStorage is not a constructor" at load. This test catches it.
 */

/** Action modules that are safe to import from the browser. */
const CLIENT_SAFE_ACTION_MODULES: Record<string, string> = {
  "admin/schemas": "pure zod schemas and constants",
  likes: "exports only createServerFn wrappers (predates the .functions name)",
};

// Server-only loaders imported by route files inside createServerFn handlers.
const SERVER_LOADER = /-data\.ts$/u;

const clientFiles = listFiles(["app", "components", "hooks"], TS_FILE)
  .filter((f) => !f.startsWith("app/routes/"))
  .filter((f) => !SERVER_LOADER.test(f))
  .filter((f) => !["app/start.ts", "app/routeTree.gen.ts"].includes(f));

const VALUE_IMPORT =
  /^import\s+(?!type\s)[^;]*?from\s+["']@\/lib\/(?<layer>actions|server)\/(?<mod>[^"']+)["']/gmu;
const FUNCTIONS_MODULE = /\.functions\.ts$/u;
const CREATE_SERVER_FN = /\bcreateServerFn\b/u;

describe("client/server boundary", () => {
  it("browser UI imports only createServerFn modules from lib/actions, never lib/server", () => {
    const violations: string[] = [];
    for (const file of clientFiles) {
      for (const match of readRepoFile(file).matchAll(VALUE_IMPORT)) {
        const { layer, mod } = match.groups ?? {};
        const ok =
          layer === "actions" &&
          (mod?.endsWith(".functions") ||
            (mod !== undefined && mod in CLIENT_SAFE_ACTION_MODULES));
        if (!ok) {
          violations.push(`${file} -> @/lib/${layer}/${mod}`);
        }
      }
    }
    // Fix: add (or use) a createServerFn wrapper in lib/actions/<x>.functions.ts
    // and import that. Type-only imports (`import type`) are fine.
    expect(violations).toEqual([]);
  });

  it("every *.functions.ts module defines server functions", () => {
    const files = listFiles(["lib/actions"], FUNCTIONS_MODULE);
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      expect(readRepoFile(file), file).toMatch(CREATE_SERVER_FN);
    }
  });
});
