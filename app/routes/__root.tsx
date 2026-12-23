import {
  createRootRoute,
  HeadContent,
  Outlet,
  Scripts,
} from "@tanstack/react-router";
import { createIsomorphicFn } from "@tanstack/react-start";
import { I18nextProvider, useTranslation } from "react-i18next";
import { AgentationProvider } from "@/components/agentation-provider";
import { ClientThemeProvider } from "@/components/client-theme-provider";
import { DefaultRouteError } from "@/components/errors/default-route-error";
import NotFoundError from "@/components/errors/not-found-error";
import { NavigationProgress } from "@/components/ui/navigation-progress";
import { Toaster } from "@/components/ui/sonner";
import { reusableCurrentUser } from "@/hooks/use-current-user";
import i18n, { i18nInit, syncI18nLocale } from "@/i18n";
import { getCurrentUserFn } from "@/lib/actions/user.functions";
import {
  DEFAULT_LOCALE,
  getBrowserInitialLocale,
  getServerLocale,
  ssrLocaleScript,
} from "@/lib/locale";
import { metaT, ogLocale } from "@/lib/seo/page-meta";
import { getSiteUrl } from "@/lib/seo/site-url";
import { themeScript } from "@/lib/theme-script";
import appCss from "../globals.css?url";

// The locale only changes through LanguageSwitcher, which reloads the page, so
// the client keeps the value SSR wrote into the HTML.
const resolveLocale = createIsomorphicFn()
  .server(() =>
    getServerLocale().catch((error) => {
      console.error("Failed to resolve locale:", error);
      return DEFAULT_LOCALE;
    })
  )
  .client(() => getBrowserInitialLocale());

export const Route = createRootRoute({
  beforeLoad: async ({ matches }) => {
    // Single source of truth for the authenticated user across all routes.
    // Fetched on the server; client navigations and preloads reuse it until
    // `router.invalidate()` (see reusableCurrentUser).
    const knownUser = reusableCurrentUser(matches);
    const [currentUser, locale] = await Promise.all([
      knownUser === undefined ? getCurrentUserFn() : knownUser,
      resolveLocale(),
    ]);
    await i18nInit;
    if (i18n.language !== locale) {
      await i18n.changeLanguage(locale);
    }
    return { currentUser, locale };
  },
  onError: (error) => {
    console.error("Route error:", error);
  },
  errorComponent: DefaultRouteError,
  head: ({ match }) => ({
    meta: [
      { charSet: "utf-8" },
      // resizes-content: Android Chrome shrinks the layout (and dvh) when the
      // keyboard opens, so bottom-pinned CTAs stay above it. iOS ignores it.
      // No viewport-fit=cover: pages pad only px-4, so landscape content would
      // slide under the notch.
      {
        name: "viewport",
        content:
          "width=device-width, initial-scale=1, interactive-widget=resizes-content",
      },
      { title: "VibeDev ID" },
      {
        name: "description",
        content: metaT(match.context.locale)("siteDescription"),
      },
      { property: "og:site_name", content: "VibeDev ID" },
      { property: "og:locale", content: ogLocale(match.context.locale) },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:site", content: "@vibedevid" },
      { name: "twitter:creator", content: "@vibedevid" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", type: "image/svg+xml", href: "/default-favicon.svg" },
    ],
  }),
  notFoundComponent: NotFoundError,
  component: RootLayout,
});

function RootLayout() {
  const { locale } = Route.useRouteContext();
  syncI18nLocale(locale);
  const { t } = useTranslation("common");
  const siteUrl = getSiteUrl();

  return (
    <html
      className="font-sans antialiased"
      lang={locale}
      suppressHydrationWarning
    >
      <head>
        {/* Also creates the theme-color meta (browser chrome color), which
            ThemeColorSync updates on toggles. React must not render it: see
            lib/theme-script.ts. */}
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: theme class must be set before first paint.
          dangerouslySetInnerHTML={{ __html: themeScript }}
        />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: SSR locale marker must run before hydration.
          dangerouslySetInnerHTML={{ __html: ssrLocaleScript(locale) }}
        />
        <HeadContent />
        {import.meta.env.DEV ? (
          // biome-ignore lint/performance/noSyncScripts: dev-only react-grab overlay must load before the app hydrates; never shipped to production.
          <script
            crossOrigin="anonymous"
            src="//unpkg.com/react-grab/dist/index.global.js"
          />
        ) : null}
        <link href="//cdn.jsdelivr.net" rel="dns-prefetch" />
        <link href="//utfs.io" rel="dns-prefetch" />
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "VibeDev ID",
            alternateName: [
              "Komunitas Vibe Coding Indonesia",
              "VibeDev Indonesia",
            ],
            url: siteUrl,
            logo: `${siteUrl}/vibedevid_final_black.svg`,
            description:
              "Komunitas vibe coding Indonesia No. 1 untuk developer, AI enthusiasts, dan tech innovators. Tempat belajar coding pake AI, kolaborasi project open source, dan networking dengan vibe coder Indonesia terbaik.",
            foundingDate: "2024",
            sameAs: [
              "https://x.com/vibedevid",
              "https://github.com/vibedevid",
              "https://instagram.com/vibedev.id",
            ],
          })}
        </script>
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: "VibeDev ID",
            url: siteUrl,
            inLanguage: "id-ID",
          })}
        </script>
      </head>
      <body suppressHydrationWarning>
        <a
          className="bg-background text-foreground focus:ring-ring sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[100] focus:rounded-md focus:px-4 focus:py-2 focus:ring-2"
          href="#main-content"
        >
          {t("skipToMainContent")}
        </a>
        <I18nextProvider i18n={i18n}>
          <ClientThemeProvider>
            <NavigationProgress />
            <Outlet />
            <Toaster />
          </ClientThemeProvider>
        </I18nextProvider>
        <AgentationProvider />
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: uninstall shim for the leftover Next.js service worker.
          dangerouslySetInnerHTML={{
            __html: `
            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
              window.addEventListener('load', function() {
                navigator.serviceWorker.getRegistrations()
                  .then(function(registrations) {
                    return Promise.all(registrations.map(function(registration) {
                      return registration.unregister();
                    }));
                  })
                  .catch(function() {});
                if (window.caches) {
                  caches.keys().then(function(keys) {
                    return Promise.all(keys.map(function(key) {
                      return caches.delete(key);
                    }));
                  }).catch(function() {});
                }
              });
            }
          `,
          }}
        />
        <Scripts />
      </body>
    </html>
  );
}
