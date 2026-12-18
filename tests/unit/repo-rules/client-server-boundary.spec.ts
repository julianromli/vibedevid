import path from "node:path";
import ts from "typescript";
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
  "lib/actions/admin/schemas": "pure zod schemas and constants",
  "lib/actions/likes":
    "exports only createServerFn wrappers (predates the .functions name)",
};

// Server-only loaders imported by route files inside createServerFn handlers.
const SERVER_LOADER = /-data\.ts$/u;
const FUNCTIONS_MODULE = /\.functions\.ts$/u;
const SCRIPT_EXT = /\.(?:tsx?|jsx?)$/u;
const SERVER_LAYER = /^lib\/(?:actions|server)\//u;

const clientFiles = listFiles(["app", "components", "hooks"], TS_FILE)
  .filter((f) => !f.startsWith("app/routes/"))
  .filter((f) => !SERVER_LOADER.test(f))
  .filter((f) => !["app/start.ts", "app/routeTree.gen.ts"].includes(f));

/** Repo-relative module id for a specifier, or null for packages. */
function resolveSpecifier(from: string, spec: string): string | null {
  let target: string;
  if (spec.startsWith("@/")) {
    target = spec.slice(2);
  } else if (spec.startsWith(".")) {
    target = path.posix.normalize(
      path.posix.join(path.posix.dirname(from), spec)
    );
  } else {
    return null;
  }
  return target.replace(SCRIPT_EXT, "");
}

function isTypeOnlyImport(node: ts.ImportDeclaration): boolean {
  const clause = node.importClause;
  if (!clause) {
    return false; // side-effect import runs the module
  }
  if (clause.isTypeOnly) {
    return true;
  }
  const bindings = clause.namedBindings;
  return (
    !clause.name &&
    bindings !== undefined &&
    ts.isNamedImports(bindings) &&
    bindings.elements.length > 0 &&
    bindings.elements.every((el) => el.isTypeOnly)
  );
}

function isTypeOnlyExport(node: ts.ExportDeclaration): boolean {
  if (node.isTypeOnly) {
    return true;
  }
  const clause = node.exportClause;
  return (
    clause !== undefined &&
    ts.isNamedExports(clause) &&
    clause.elements.length > 0 &&
    clause.elements.every((el) => el.isTypeOnly)
  );
}

/** Runtime (value) module dependencies of a file, resolved to repo ids. */
function runtimeDeps(file: string): string[] {
  const sf = ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true
  );
  const deps: string[] = [];
  for (const node of sf.statements) {
    let spec: ts.Expression | undefined;
    if (ts.isImportDeclaration(node) && !isTypeOnlyImport(node)) {
      spec = node.moduleSpecifier;
    } else if (ts.isExportDeclaration(node) && !isTypeOnlyExport(node)) {
      spec = node.moduleSpecifier;
    }
    if (spec && ts.isStringLiteral(spec)) {
      const id = resolveSpecifier(file, spec.text);
      if (id) {
        deps.push(id);
      }
    }
  }
  return deps;
}

function definesServerFn(file: string): boolean {
  const sf = ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true
  );
  let found = false;
  const visit = (node: ts.Node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "createServerFn"
    ) {
      found = true;
    }
    if (!found) {
      ts.forEachChild(node, visit);
    }
  };
  visit(sf);
  return found;
}

describe("client/server boundary", () => {
  it("browser UI imports only createServerFn modules from lib/actions, never lib/server", () => {
    const violations: string[] = [];
    for (const file of clientFiles) {
      for (const dep of runtimeDeps(file)) {
        if (!SERVER_LAYER.test(dep)) {
          continue;
        }
        const ok =
          dep.startsWith("lib/actions/") &&
          (dep.endsWith(".functions") || dep in CLIENT_SAFE_ACTION_MODULES);
        if (!ok) {
          violations.push(`${file} -> ${dep}`);
        }
      }
    }
    // Fix: add (or use) a createServerFn wrapper in lib/actions/<x>.functions.ts
    // and import that. Type-only imports and re-exports are fine.
    expect(violations).toEqual([]);
  });

  it("every *.functions.ts module calls createServerFn", () => {
    const files = listFiles(["lib/actions"], FUNCTIONS_MODULE);
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((f) => !definesServerFn(f))).toEqual([]);
  });
});
