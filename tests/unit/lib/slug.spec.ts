import { describe, expect, it } from "vite-plus/test";
import { slugifyTitle } from "@/lib/slug";

describe("slugifyTitle", () => {
  it("turns a title into lowercase words joined by hyphens", () => {
    expect(slugifyTitle("  Hello, World!  ")).toBe("hello-world");
  });

  it("keeps accented Latin letters as their base letter", () => {
    // QA: "QA editor post ünïcode 日本" became "qa-editor-post-ncode".
    expect(slugifyTitle("QA editor post ünïcode 日本")).toBe(
      "qa-editor-post-unicode"
    );
    expect(slugifyTitle("Café Señor Crème Brûlée")).toBe(
      "cafe-senor-creme-brulee"
    );
  });

  it("spells out Latin letters that have no accent to strip", () => {
    expect(slugifyTitle("Straße Æther Øresund Łódź Đà Nẵng")).toBe(
      "strasse-aether-oresund-lodz-da-nang"
    );
  });

  it("falls back when nothing Latin is left", () => {
    expect(slugifyTitle("日本語")).toBe("project");
  });

  it("trims to the max length without a trailing hyphen", () => {
    expect(slugifyTitle("abc def", 4)).toBe("abc");
  });
});
