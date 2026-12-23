import { ThemeProvider, useTheme } from "next-themes";
import { useEffect } from "react";
import {
  DEFAULT_THEME,
  THEME_COLORS,
  THEME_STORAGE_KEY,
} from "@/lib/theme-script";

interface ClientThemeProviderProps {
  children: React.ReactNode;
}

// next-themes always renders its own inline script inside <body>, which can run after
// the first paint. The blocking script in <head> (lib/theme-script.ts) does that job,
// so the next-themes script is made inert with a non-JavaScript type.
const inertScriptProps = { type: "text/plain" } as const;

/** Keeps the browser chrome (status bar, URL bar) on the page background after a toggle. */
function ThemeColorSync() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (!resolvedTheme) {
      return;
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute(
        "content",
        resolvedTheme === "light" ? THEME_COLORS.light : THEME_COLORS.dark
      );
  }, [resolvedTheme]);
  return null;
}

export function ClientThemeProvider({ children }: ClientThemeProviderProps) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme={DEFAULT_THEME}
      disableTransitionOnChange
      enableSystem
      scriptProps={inertScriptProps}
      storageKey={THEME_STORAGE_KEY}
    >
      <ThemeColorSync />
      {children}
    </ThemeProvider>
  );
}
