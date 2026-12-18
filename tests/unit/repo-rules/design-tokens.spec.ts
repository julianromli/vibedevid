import { describe, expect, it } from "vite-plus/test";
import { listFiles, readRepoFile, TS_FILE } from "./source-files";

/**
 * Mechanical parts of DESIGN.md. Rules that need judgment (which variant,
 * which status hue) stay in DESIGN.md; everything a regex can see lives here.
 *
 * Baselines are ratchets: they list the violations that existed when the rule
 * was added. A new file may not add any; fixing one means lowering its count.
 */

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
 * status markers listed in DESIGN.md (Colors). Interface chrome uses tokens.
 */
const RAW_PALETTE =
  /\b(?:bg|text|border|ring|from|to|via|fill|stroke|outline|divide|placeholder|shadow|decoration|caret|accent)-(?:zinc|gray|slate|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b/gu;
const RAW_PALETTE_BASELINE: Record<string, number> = {
  "app/(admin)/dashboard/boards/admin-management/components/admin-management-board.tsx": 4,
  "app/(admin)/dashboard/boards/analytics/index.tsx": 3,
  "app/(admin)/dashboard/boards/blog/components/posts-table.tsx": 4,
  "app/(admin)/dashboard/boards/comments/components/reports-table.tsx": 4,
  "app/(admin)/dashboard/boards/projects/components/projects-table.tsx": 3,
  "app/(admin)/dashboard/boards/testimonials/components/testimonials-table.tsx": 4,
  "app/(admin)/dashboard/boards/users/components/user-actions.tsx": 1,
  "app/(admin)/dashboard/boards/users/components/user-stats.tsx": 1,
  "app/(admin)/dashboard/boards/users/components/users-table.tsx": 6,
  "app/event/[slug]/event-detail-data.tsx": 1,
  "app/privacy-policy/privacy-policy-client.tsx": 2,
  "app/terms-of-service/terms-of-service-client.tsx": 2,
  "components/blog/novel-ai-selector.tsx": 1,
  "components/blog/novel-link-selector.tsx": 1,
  "components/event/cover-image-uploader.tsx": 2,
  "components/event/event-card.tsx": 2,
  "components/project/project-edit-client.tsx": 1,
  "components/ui/prominent-like-button.tsx": 2,
  "components/ui/user-avatar.tsx": 1,
  "components/ui/video-vibe-coding-manager.tsx": 2,
  "components/ui/youtube-video-showcase.tsx": 6,
};

/** A dimmed focus ring. Use the full `ring` with a `ring-offset-background` gap. */
const DIMMED_RING = /\bring-ring\/\d+/gu;
const DIMMED_RING_BASELINE: Record<string, number> = {
  "components/ui/badge.tsx": 1,
  "components/ui/multiselect.tsx": 1,
  "components/ui/select.tsx": 1,
  "components/ui/tabs.tsx": 1,
};

/** Text made quieter with opacity below /80. Use muted- or subtle-foreground. */
const FADED_TEXT =
  /\btext-(?:foreground|muted-foreground|subtle-foreground|primary|card-foreground|popover-foreground)\/(?:[1-7]\d|\d)\b/gu;
const FADED_TEXT_BASELINE: Record<string, number> = {
  "app/dashboard/posts/post-dashboard-client.tsx": 1,
  "components/blog/cover-image-uploader.tsx": 4,
  "components/features-8.tsx": 5,
  "components/profile/empty-state.tsx": 1,
};

/** Arbitrary pixel spacing. Use the Tailwind spacing scale. */
const PX_SPACING =
  /(?<![\w-])-?(?:p|px|py|pt|pb|pl|pr|ps|pe|m|mx|my|mt|mb|ml|mr|ms|me|gap|gap-x|gap-y|space-x|space-y)-\[\d+(?:\.\d+)?px\]/gu;
const PX_SPACING_BASELINE: Record<string, number> = {
  "components/ui/animated-gradient-text.tsx": 1,
  "components/ui/scroll-area.tsx": 2,
  "components/ui/tabs.tsx": 1,
};

describe("design token rules (DESIGN.md)", () => {
  it.each([
    ["raw palette classes", RAW_PALETTE, RAW_PALETTE_BASELINE],
    ["dimmed focus rings", DIMMED_RING, DIMMED_RING_BASELINE],
    ["text opacity below /80", FADED_TEXT, FADED_TEXT_BASELINE],
    ["arbitrary px spacing", PX_SPACING, PX_SPACING_BASELINE],
  ] as const)("adds no new %s", (_label, re, baseline) => {
    // Over the baseline: use a semantic token instead. Under it: you fixed
    // one, so lower the count (or drop the file) in the baseline above.
    expect(countPerFile(re)).toEqual(baseline);
  });

  it("keeps the button variants a closed set", () => {
    const src = readRepoFile("components/ui/button.tsx");
    const block = src.slice(src.indexOf("variant: {"), src.indexOf("size: {"));
    const keys = [...block.matchAll(VARIANT_KEY)].map((m) => m.groups?.key);
    // Adding a variant is a design decision: update DESIGN.md's variant tree.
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

  it("keeps text fields at text-base below md so iOS does not zoom", () => {
    const src = readRepoFile("components/ui/form-classes.ts");
    const field = src.match(FIELD_CLASSES)?.groups?.classes ?? "";
    expect(field.split(" ")).toEqual(
      expect.arrayContaining(["text-base", "md:text-sm"])
    );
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
