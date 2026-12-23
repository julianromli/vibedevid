import { beforeAll, describe, expect, it } from "vite-plus/test";
import i18n, { i18nInit } from "@/i18n";
import type { publicPageHead } from "@/lib/seo/page-meta";
import { metaT, staticPageHead } from "@/lib/seo/page-meta";

function metaContent(
  head: ReturnType<typeof publicPageHead>,
  key: string
): string | undefined {
  for (const entry of head.meta) {
    if ("title" in entry && key === "title") {
      return entry.title;
    }
    if ("name" in entry && entry.name === key) {
      return entry.content;
    }
    if ("property" in entry && entry.property === key) {
      return entry.content;
    }
  }
}

describe("page meta locale", () => {
  beforeAll(async () => {
    await i18nInit;
  });

  it("uses the request locale for static page titles, descriptions and og:locale", () => {
    const en = staticPageHead("terms", "/terms-of-service", "en");
    const id = staticPageHead("terms", "/terms-of-service", "id");

    expect(metaContent(en, "title")).toBe("Terms of Service | VibeDev ID");
    expect(metaContent(en, "og:locale")).toBe("en_US");
    expect(metaContent(en, "description")).toContain("Terms of Service");
    expect(metaContent(id, "title")).toBe("Syarat Layanan | VibeDev ID");
    expect(metaContent(id, "og:locale")).toBe("id_ID");
    expect(en.links).toEqual(id.links);
  });

  it("does not depend on the shared i18n language", async () => {
    await i18n.changeLanguage("id");
    expect(metaT("en")("pages.blog.description")).toContain("Articles");
    await i18n.changeLanguage("en");
    expect(metaT("id")("pages.blog.description")).toContain("Artikel");
    await i18n.changeLanguage("id");
  });

  it("falls back to the default locale for unknown values", () => {
    expect(metaT(undefined)("pages.auth.title")).toBe("Masuk | VibeDev ID");
    expect(metaT("fr")("pages.auth.title")).toBe("Masuk | VibeDev ID");
  });

  it("interpolates fallbacks for detail pages", () => {
    expect(metaT("en")("profileDescription", { name: "Ana" })).toBe(
      "Ana's profile on VibeDev ID"
    );
  });
});
