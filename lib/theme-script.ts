// Blocking theme script for <head>. Sets the theme class and color-scheme on <html>
// before first paint, with the same storage key, default, and attribute as the
// next-themes ThemeProvider in components/client-theme-provider.tsx.
// Plain string on purpose: bundlers can rewrite functions (e.g. esbuild `__name()`),
// which breaks code shipped with fn.toString().
// The script also owns the single <meta name="theme-color">: it creates it, and
// ThemeColorSync updates it. React must not render that meta, because React 19
// hydrates hoisted <meta> tags by their `content`; once the script has changed
// the color, React would no longer match its tag and would add a second one.
export const THEME_STORAGE_KEY = "theme";
export const DEFAULT_THEME = "dark";

/** `--background` of each theme (app/globals.css) in hex, for <meta name="theme-color">. */
export const THEME_COLORS = {
  dark: "#0a0a0a", // oklch(0.145 0 0)
  light: "#fafafa", // oklch(0.985 0 0)
} as const;

export const themeScript = `(function(){var d=document.documentElement,t;try{t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})}catch(e){}t=t||${JSON.stringify(DEFAULT_THEME)};if(t==="system")t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";if(t!=="light"&&t!=="dark"){t=${JSON.stringify(DEFAULT_THEME)};try{localStorage.setItem(${JSON.stringify(THEME_STORAGE_KEY)},t)}catch(e){}}d.classList.remove("light","dark");d.classList.add(t);d.style.colorScheme=t;var m=document.querySelector('meta[name="theme-color"]');if(!m){m=document.createElement("meta");m.setAttribute("name","theme-color");document.head.appendChild(m)}m.setAttribute("content",t==="light"?${JSON.stringify(THEME_COLORS.light)}:${JSON.stringify(THEME_COLORS.dark)})})()`;
