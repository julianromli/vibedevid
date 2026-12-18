import ts from "typescript";
import { describe, expect, it } from "vite-plus/test";
import type { Counts } from "./ratchet";
import { baselineFor } from "./ratchet";
import { listFiles, readRepoFile } from "./source-files";

/**
 * Conventions agents kept missing in the 2026-12 eval, whatever docs they had.
 * Both are ratchets (see ./ratchet.ts): old code is grandfathered, new code is not.
 */

const TSX_FILE = /\.tsx$/u;
const TS_ONLY_FILE = /\.ts$/u;
const SPEC_FILE = /\.spec\.tsx?$/u;
const FUNCTIONS_MODULE = /\.functions\.ts$/u;
const WORD = /\p{L}{2,}/u;
/** Attributes whose value a person reads or hears. */
const COPY_ATTRIBUTES = new Set([
  "placeholder",
  "title",
  "alt",
  "aria-label",
  "aria-description",
  "label",
]);

function parse(file: string, kind = ts.ScriptKind.TS) {
  return ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true,
    kind
  );
}

function isStringish(
  node: ts.Node | undefined
): node is ts.StringLiteral | ts.NoSubstitutionTemplateLiteral {
  return (
    node !== undefined &&
    (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
  );
}

/** Hardcoded copy: JSX text, string children, and copy attributes. */
function hardcodedCopy(file: string): number {
  let n = 0;
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && WORD.test(node.text)) {
      n += 1;
    } else if (
      ts.isJsxExpression(node) &&
      !ts.isJsxAttribute(node.parent) &&
      isStringish(node.expression) &&
      WORD.test(node.expression.text)
    ) {
      n += 1;
    } else if (
      ts.isJsxAttribute(node) &&
      COPY_ATTRIBUTES.has(node.name.getText())
    ) {
      const init = node.initializer;
      const value = init && ts.isJsxExpression(init) ? init.expression : init;
      if (isStringish(value) && WORD.test(value.text)) {
        n += 1;
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(parse(file, ts.ScriptKind.TSX));
  return n;
}

/** `name` for every exported async function, plus names wrapped by *.functions.ts. */
function serverActions(): string[] {
  const wrapped = new Set<string>();
  for (const file of listFiles(["lib/actions"], FUNCTIONS_MODULE)) {
    for (const node of parse(file).statements) {
      if (
        !(
          ts.isImportDeclaration(node) &&
          ts.isStringLiteral(node.moduleSpecifier) &&
          node.moduleSpecifier.text.startsWith("@/lib/actions/")
        )
      ) {
        continue;
      }
      const bindings = node.importClause?.namedBindings;
      if (
        node.importClause?.isTypeOnly ||
        !bindings ||
        !ts.isNamedImports(bindings)
      ) {
        continue;
      }
      const mod = `${node.moduleSpecifier.text.slice(2)}.ts`;
      for (const el of bindings.elements) {
        if (!el.isTypeOnly) {
          wrapped.add(`${mod}#${(el.propertyName ?? el.name).text}`);
        }
      }
    }
  }

  const actions: string[] = [];
  const actionFiles = listFiles(["lib/actions"], TS_ONLY_FILE).filter(
    (f) => !(FUNCTIONS_MODULE.test(f) || f.endsWith("schemas.ts"))
  );
  for (const file of actionFiles) {
    for (const node of parse(file).statements) {
      const exported = (ts.getModifiers(node as ts.HasModifiers) ?? []).some(
        (m) => m.kind === ts.SyntaxKind.ExportKeyword
      );
      if (!exported) {
        continue;
      }
      const names: [string, boolean][] = [];
      if (ts.isFunctionDeclaration(node) && node.name) {
        const isAsync = (ts.getModifiers(node) ?? []).some(
          (m) => m.kind === ts.SyntaxKind.AsyncKeyword
        );
        names.push([node.name.text, isAsync]);
      } else if (ts.isVariableStatement(node)) {
        for (const decl of node.declarationList.declarations) {
          if (ts.isIdentifier(decl.name)) {
            // createServerFn(...).handler(...) defined in an action module.
            const isServerFn =
              decl.initializer?.getText().startsWith("createServerFn(") ??
              false;
            names.push([decl.name.text, isServerFn]);
          }
        }
      }
      for (const [name, isAsync] of names) {
        if (isAsync || wrapped.has(`${file}#${name}`)) {
          actions.push(`${file}#${name}`);
        }
      }
    }
  }
  return actions;
}

describe("UI copy goes through i18n", () => {
  it("adds no hardcoded user-facing copy", () => {
    // Put the string in messages/en/*.json and messages/id/*.json and render
    // it with t("..."). The admin dashboard (app/(admin)/) is English-only.
    const actual: Counts = {};
    for (const file of listFiles(["app", "components"], TSX_FILE)) {
      if (file.startsWith("app/(admin)/")) {
        continue;
      }
      const n = hardcodedCopy(file);
      if (n > 0) {
        actual[file] = n;
      }
    }
    expect(actual).toEqual(baselineFor("jsx-text", actual));
  });
});

describe("server actions have tests", () => {
  it("calls every server action from at least one spec", () => {
    // Add a spec under tests/unit/ that calls the new action (see
    // tests/unit/lib/events.spec.ts for the mocked-db pattern).
    const specs = listFiles(["tests/unit"], SPEC_FILE)
      .filter((f) => !f.startsWith("tests/unit/repo-rules/"))
      .map((f) => readRepoFile(f))
      .join("\n");
    const actual: Counts = {};
    for (const id of serverActions()) {
      const name = id.split("#")[1] ?? "";
      if (!new RegExp(`\\b${name}\\s*\\(`, "u").test(specs)) {
        actual[id] = 1;
      }
    }
    expect(actual).toEqual(baselineFor("untested-actions", actual));
  });
});
