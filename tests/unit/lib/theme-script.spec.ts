import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vite-plus/test";
import { ClientThemeProvider } from "@/components/client-theme-provider";
import { THEME_COLORS, themeScript } from "@/lib/theme-script";
import { readRepoFile } from "../repo-rules/source-files";

const PLAIN_SCRIPT_TAG_RE = /<script type="text\/plain"/u;
// A JSX <meta ... name="theme-color" ...> element (attributes may span lines).
const THEME_COLOR_JSX_RE = /<meta\b[^>]*theme-color/u;

function run(stored: string | null, systemDark = false) {
  const html = document.documentElement;
  html.className = "font-sans antialiased";
  html.style.colorScheme = "";
  if (stored === null) {
    localStorage.removeItem("theme");
  } else {
    localStorage.setItem("theme", stored);
  }
  vi.stubGlobal("matchMedia", (q: string) => ({
    matches: systemDark && q.includes("dark"),
  }));
  new Function(themeScript)();
  return `${html.className}|${html.style.colorScheme}`;
}

describe("themeScript", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it("applies the stored theme, the system theme, or the dark default", () => {
    expect(run(null)).toBe("font-sans antialiased dark|dark");
    expect(run("light")).toBe("font-sans antialiased light|light");
    expect(run("dark")).toBe("font-sans antialiased dark|dark");
    expect(run("system", false)).toBe("font-sans antialiased light|light");
    expect(run("system", true)).toBe("font-sans antialiased dark|dark");
    expect(run("bogus")).toBe("font-sans antialiased dark|dark");
    expect(localStorage.getItem("theme")).toBe("dark");
  });

  it("keeps exactly one <meta name=theme-color> on the resolved theme's background", () => {
    const metas = () =>
      [...document.querySelectorAll('meta[name="theme-color"]')].map(
        (m) => (m as HTMLMetaElement).content
      );
    try {
      run("light");
      expect(metas()).toEqual([THEME_COLORS.light]);
      run("dark");
      expect(metas()).toEqual([THEME_COLORS.dark]);
      run("light");
      expect(metas()).toEqual([THEME_COLORS.light]);
    } finally {
      for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
        m.remove();
      }
    }
  });

  it("is the only source of <meta name=theme-color>", () => {
    // React 19 hydrates hoisted <meta> tags by `content`, so a theme-color meta
    // rendered by React would be duplicated once the script changes its color.
    // Let themeScript create it instead (see lib/theme-script.ts).
    const sources = [
      "app/routes/__root.tsx",
      "components/client-theme-provider.tsx",
    ];
    for (const file of sources) {
      expect(readRepoFile(file), file).not.toMatch(THEME_COLOR_JSX_RE);
    }
  });

  it("is a plain string without bundler helpers", () => {
    expect(themeScript).not.toContain("__name");
  });

  it("next-themes' own body script is rendered inert", () => {
    const html = renderToString(createElement(ClientThemeProvider, null, "x"));
    expect(html).toMatch(PLAIN_SCRIPT_TAG_RE);
  });
});
