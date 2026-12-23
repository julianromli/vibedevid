import i18n from "@/i18n";
import type { Locale } from "@/lib/locale";
import { DEFAULT_LOCALE, isLocale } from "@/lib/locale";
import { absoluteUrl, getSiteUrl } from "@/lib/seo/site-url";

type HeadMeta =
  | { title: string }
  | { name: string; content: string }
  | { property: string; content: string };

/**
 * Translator for the `metadata` messages in the request locale. Route `head()`
 * runs after the root `beforeLoad` has initialized i18n, and `getFixedT` does
 * not depend on the shared instance's current language, so concurrent SSR
 * requests in different locales cannot leak into each other.
 */
export function metaT(locale: string | undefined) {
  return i18n.getFixedT(isLocale(locale) ? locale : DEFAULT_LOCALE, "metadata");
}

/** Open Graph locale for a site locale. */
export function ogLocale(locale: string | undefined): "id_ID" | "en_US" {
  return locale === "en" ? "en_US" : "id_ID";
}

type StaticPage = "home" | "projects" | "blog" | "events" | "privacy" | "terms";

/** `publicPageHead` for a page whose title and description live in `metadata.pages`. */
export function staticPageHead(
  page: StaticPage,
  path: string,
  locale: string | undefined
) {
  const t = metaT(locale);
  return publicPageHead({
    title: t(`pages.${page}.title`),
    description: t(`pages.${page}.description`),
    path,
    locale: isLocale(locale) ? locale : DEFAULT_LOCALE,
  });
}

interface PublicPageHeadInput {
  description: string;
  /** Absolute image URL. Empty values fall back to the site OG image. */
  image?: string | null;
  /** Site locale of the request (`context.locale`); sets `og:locale`. */
  locale?: Locale;
  /** Path beginning with `/`. Use `/` for the homepage. */
  path: string;
  title: string;
  type?: "website" | "article" | "profile";
}

/**
 * Title, description, canonical, Open Graph, and Twitter tags for one public page.
 * Child route meta replaces the root tag with the same `name` or `property`.
 */
export function publicPageHead({
  title,
  description,
  path,
  image,
  type = "website",
  locale = DEFAULT_LOCALE,
}: PublicPageHeadInput): {
  meta: HeadMeta[];
  links: Array<{ rel: "canonical"; href: string }>;
} {
  const url = path === "/" ? getSiteUrl() : absoluteUrl(path);
  const trimmedDescription = description.trim() || title;
  const ogImage = image?.trim() ? image.trim() : absoluteUrl("/og-image.png");
  const usingDefaultImage = ogImage === absoluteUrl("/og-image.png");

  return {
    meta: [
      { title },
      { name: "description", content: trimmedDescription },
      { property: "og:title", content: title },
      { property: "og:description", content: trimmedDescription },
      { property: "og:url", content: url },
      { property: "og:type", content: type },
      { property: "og:locale", content: ogLocale(locale) },
      { property: "og:image", content: ogImage },
      { property: "og:image:alt", content: title },
      ...(usingDefaultImage
        ? [
            { property: "og:image:type", content: "image/png" },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
          ]
        : []),
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: trimmedDescription },
      { name: "twitter:image", content: ogImage },
    ],
    links: [{ rel: "canonical", href: url }],
  };
}
