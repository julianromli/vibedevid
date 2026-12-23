import { describe, expect, it } from "vite-plus/test";
import { getFaviconUrl } from "@/lib/favicon-utils";

describe("getFaviconUrl", () => {
  it("points at the favicon service for the website's origin", () => {
    expect(getFaviconUrl("https://github.com/org/repo")).toBe(
      "https://www.google.com/s2/favicons?domain=https%3A%2F%2Fgithub.com&sz=32"
    );
    expect(getFaviconUrl("example.com")).toBe(
      "https://www.google.com/s2/favicons?domain=https%3A%2F%2Fexample.com&sz=32"
    );
  });

  it("falls back to the default icon for empty or non-domain input", () => {
    expect(getFaviconUrl("")).toBe("/default-favicon.svg");
    expect(getFaviconUrl("http://localhost")).toBe("/default-favicon.svg");
    expect(getFaviconUrl("http://127.0.0.1")).toBe("/default-favicon.svg");
  });
});
