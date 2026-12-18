import ts from "typescript";
import { readRepoFile } from "./source-files";

/**
 * A static view of the server actions in one file: every top-level function,
 * arrow function and `createServerFn(...).handler(fn)` export, plus where in
 * its body (or a same-file helper it calls) a pattern first appears.
 */
export interface ActionFn {
  body: string;
  exported: boolean;
}

const HANDLER_METHOD = "handler";

/** The callback passed to `.handler(...)` anywhere in a builder chain. */
function handlerCallback(expr: ts.Expression): ts.Expression | undefined {
  let node: ts.Expression = expr;
  while (ts.isCallExpression(node)) {
    const callee = node.expression;
    if (
      ts.isPropertyAccessExpression(callee) &&
      callee.name.text === HANDLER_METHOD
    ) {
      return node.arguments[0];
    }
    if (!ts.isPropertyAccessExpression(callee)) {
      return;
    }
    node = callee.expression;
  }
}

function isFunctionLike(
  node: ts.Node | undefined
): node is ts.ArrowFunction | ts.FunctionExpression {
  return (
    node !== undefined &&
    (ts.isArrowFunction(node) || ts.isFunctionExpression(node))
  );
}

function isExported(node: ts.Node): boolean {
  return (
    ts.canHaveModifiers(node) &&
    (ts.getModifiers(node) ?? []).some(
      (m) => m.kind === ts.SyntaxKind.ExportKeyword
    )
  );
}

/** Arrow/function-expression consts and `createServerFn().handler(fn)` exports. */
function addVariableFunctions(
  node: ts.VariableStatement,
  sf: ts.SourceFile,
  fns: Map<string, ActionFn>
) {
  for (const decl of node.declarationList.declarations) {
    const init = decl.initializer;
    if (!(ts.isIdentifier(decl.name) && init)) {
      continue;
    }
    const fn = isFunctionLike(init) ? init : handlerCallback(init);
    if (isFunctionLike(fn)) {
      fns.set(decl.name.text, {
        body: fn.getText(sf),
        exported: isExported(node),
      });
    }
  }
}

export function actionFunctions(file: string): Map<string, ActionFn> {
  const sf = ts.createSourceFile(
    file,
    readRepoFile(file),
    ts.ScriptTarget.Latest,
    true
  );
  const fns = new Map<string, ActionFn>();
  for (const node of sf.statements) {
    if (ts.isFunctionDeclaration(node) && node.name && node.body) {
      fns.set(node.name.text, {
        body: node.body.getText(sf),
        exported: isExported(node),
      });
    } else if (ts.isVariableStatement(node)) {
      addVariableFunctions(node, sf, fns);
    }
  }
  return fns;
}

/**
 * Offset in `name`'s body where `re` first takes effect, directly or through a
 * same-file helper call; Infinity when it never does.
 */
export function firstOffset(
  fns: Map<string, ActionFn>,
  name: string,
  re: RegExp,
  seen = new Set<string>()
): number {
  const fn = fns.get(name);
  if (!fn || seen.has(name)) {
    return Number.POSITIVE_INFINITY;
  }
  seen.add(name);
  let best = fn.body.search(re);
  if (best < 0) {
    best = Number.POSITIVE_INFINITY;
  }
  for (const other of fns.keys()) {
    if (other === name) {
      continue;
    }
    const call = fn.body.search(new RegExp(`\\b${other}\\s*\\(`, "u"));
    if (
      call >= 0 &&
      call < best &&
      Number.isFinite(firstOffset(fns, other, re, new Set(seen)))
    ) {
      best = call;
    }
  }
  return best;
}

export function reaches(
  fns: Map<string, ActionFn>,
  name: string,
  re: RegExp
): boolean {
  return Number.isFinite(firstOffset(fns, name, re));
}
