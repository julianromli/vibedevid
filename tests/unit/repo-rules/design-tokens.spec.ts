import { describe, expect, it } from "vite-plus/test";
import { baselineFor } from "./ratchet";
import { listFiles, readRepoFile, TS_FILE } from "./source-files";

/**
 * Design-system rules a regex can see. Which variant or status hue to pick is
 * documented where it is used (components/ui/button.tsx).
 *
 * Known violations live in ./baselines/*.json (see ./ratchet.ts).
 */

/** Solid action fills; `bg-destructive/10` style tints are fine. */
const SOLID_ACTION_FILL =
  /\bbg-(?:destructive|danger-subtle|brand)\b(?![/-])/gu;
/** The cva definitions that own the solid action fills. */
const VARIANT_DEFINITIONS = new Set([
  "components/ui/button.tsx",
  "components/ui/badge.tsx",
]);
const VARIANT_KEY = /^\s{8}"?(?<key>[\w-]+)"?:/gmu;
const MODAL_BACKDROP = /\bbg-black\/50\b/u;
const FIELD_CLASSES = /fieldClassName\s*=\s*"(?<classes>[^"]+)"/u;

const uiFiles = listFiles(["app", "components", "hooks"], TS_FILE);

function countPerFile(re: RegExp): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const file of uiFiles) {
    const n = [...readRepoFile(file).matchAll(re)].length;
    if (n > 0) {
      counts[file] = n;
    }
  }
  return counts;
}

/**
 * Raw Tailwind palette classes. Allowed only for content-bound color and the
 * status markers (green success, amber pending, blue moderator, red admin).
 * Interface chrome uses tokens.
 */
const RAW_PALETTE =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|divide|placeholder|shadow|decoration|caret|accent)-(?:zinc|gray|slate|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/gu;

/** A dimmed focus ring. Use the full `ring` with a `ring-offset-background` gap. */
const DIMMED_RING = /\bring-ring\/\d+/gu;

/** Text made quieter with opacity below /80. Use muted- or subtle-foreground. */
const FADED_TEXT =
  /\btext-(?:foreground|muted-foreground|subtle-foreground|primary|card-foreground|popover-foreground)\/(?:[1-7]\d|\d)\b/gu;

/** Arbitrary pixel spacing. Use the Tailwind spacing scale. */
const PX_SPACING =
  /(?<![\w-])-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[\d+(?:\.\d+)?px\]/gu;

describe("design token rules", () => {
  it.each([
    ["raw palette classes", RAW_PALETTE, "raw-palette"],
    ["dimmed focus rings", DIMMED_RING, "dimmed-ring"],
    ["text opacity below /80", FADED_TEXT, "faded-text"],
    ["arbitrary px spacing", PX_SPACING, "px-spacing"],
  ] as const)("adds no new %s", (_label, re, name) => {
    // Over the baseline: use a semantic token instead. Under it: you fixed
    // one, so regenerate the baseline (UPDATE_RATCHETS=1 bun run test).
    const actual = countPerFile(re);
    expect(actual).toEqual(baselineFor(name, actual));
  });

  it("never restyles a button into a destructive or brand fill", () => {
    // Pick the variant instead: <Button variant="destructive">,
    // <AlertDialogAction variant="destructive">. Only the files that define
    // the variants may spell the fill out.
    const hits = uiFiles
      .filter((f) => !VARIANT_DEFINITIONS.has(f))
      .flatMap((f) =>
        [...readRepoFile(f).matchAll(SOLID_ACTION_FILL)].map(
          (m) => `${f}: ${m[0]}`
        )
      );
    expect(hits).toEqual([]);
  });

  it("keeps the button variants a closed set", () => {
    const src = readRepoFile("components/ui/button.tsx");
    const block = src.slice(src.indexOf("variant: {"), src.indexOf("size: {"));
    const keys = [...block.matchAll(VARIANT_KEY)].map((m) => m.groups?.key);
    // Adding a variant is a design decision: update the variant guide in
    // components/ui/button.tsx.
    expect(keys).toEqual([
      "default",
      "secondary",
      "tertiary",
      "brand",
      "destructive",
      "danger-subtle",
      "outline",
      "ghost",
      "link",
    ]);
  });

  it("gives every modal layer the same bg-black/50 backdrop", () => {
    for (const file of [
      "components/ui/dialog.tsx",
      "components/ui/alert-dialog.tsx",
      "components/ui/sheet.tsx",
      "components/ui/drawer.tsx",
    ]) {
      expect(readRepoFile(file), file).toMatch(MODAL_BACKDROP);
    }
  });

  it("keeps text fields at text-base on touch so iOS does not zoom", () => {
    // Under 16px, iOS zooms into a focused field and never zooms back. Shrink
    // only for a mouse (pointer-fine:), never by width (md:): an iPad is wide
    // and still zooms.
    const src = readRepoFile("components/ui/form-classes.ts");
    const field = src.match(FIELD_CLASSES)?.groups?.classes ?? "";
    const classes = field.split(" ");
    expect(classes).toEqual(
      expect.arrayContaining(["text-base", "pointer-fine:text-sm"])
    );
    expect(classes).not.toContain("md:text-sm");
  });

  it("loads only the Geist families", () => {
    const pkg = JSON.parse(readRepoFile("package.json")) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    const fonts = Object.keys({
      ...pkg.dependencies,
      ...pkg.devDependencies,
    }).filter((name) => name.startsWith("@fontsource"));
    expect(fonts.sort()).toEqual([
      "@fontsource-variable/geist",
      "@fontsource-variable/geist-mono",
    ]);
  });
});
