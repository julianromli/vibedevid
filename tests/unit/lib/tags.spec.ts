import { describe, expect, it } from "vite-plus/test";
import { normalizeTagNames, resolveTagIds, tagSlug } from "@/lib/tags";

describe("tagSlug", () => {
  it("joins words and punctuation runs with single hyphens", () => {
    expect(tagSlug("Next.js")).toBe("next-js");
    expect(tagSlug("  React   Native ")).toBe("react-native");
    expect(tagSlug("C++ / C#")).toBe("c-c");
    expect(tagSlug("--AI--")).toBe("ai");
  });

  it("strips accents", () => {
    expect(tagSlug("Café Crème")).toBe("cafe-creme");
  });

  it("returns an empty slug instead of a shared fallback", () => {
    expect(tagSlug("")).toBe("");
    expect(tagSlug("   ")).toBe("");
    expect(tagSlug("日本語")).toBe("");
    expect(tagSlug("!!!")).toBe("");
  });

  it("caps the length without a trailing hyphen", () => {
    const slug = tagSlug(`${"a".repeat(59)} bbb`);
    expect(slug.length).toBeLessThanOrEqual(60);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("normalizeTagNames", () => {
  it("dedupes by slug, keeping the first spelling", () => {
    expect(normalizeTagNames(["React", "react", " REACT "])).toEqual([
      { name: "React", slug: "react" },
    ]);
  });

  it("treats names that slug the same as one tag", () => {
    expect(normalizeTagNames(["Next.js", "next js", "Next-JS"])).toEqual([
      { name: "Next.js", slug: "next-js" },
    ]);
  });

  it("drops tags without a usable slug and collapses whitespace", () => {
    expect(
      normalizeTagNames(["", "  ", "日本語", "Machine   Learning"])
    ).toEqual([{ name: "Machine Learning", slug: "machine-learning" }]);
  });
});

describe("resolveTagIds", () => {
  it("prefers a slug match, falls back to a name match, and dedupes ids", () => {
    const tags = [
      { name: "Next.js", slug: "next-js" },
      { name: "React", slug: "react" },
      { name: "Vue", slug: "vue" },
    ];
    const rows = [
      // Legacy row: same name, older slug rule ("nextjs").
      { id: "t-next", name: "Next.js", slug: "nextjs" },
      { id: "t-react", name: "React", slug: "react" },
    ];
    expect(resolveTagIds(tags, rows)).toEqual(["t-next", "t-react"]);
  });

  it("returns one id when two inputs resolve to the same stored tag", () => {
    const tags = [
      { name: "JS", slug: "js" },
      { name: "JavaScript", slug: "javascript" },
    ];
    const rows = [{ id: "t-js", name: "JavaScript", slug: "js" }];
    expect(resolveTagIds(tags, rows)).toEqual(["t-js"]);
  });
});
