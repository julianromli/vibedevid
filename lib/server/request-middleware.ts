import type { CookieSerializeOptions, Cookies } from "cookie-es";
import { parse, serialize } from "cookie-es";
import { eq } from "drizzle-orm";
import type { Locale } from "@/i18n";
import { routing } from "@/i18n";
import {
  AUTH_PATH,
  ONBOARDING_PATH,
  resolveOnboardingRedirect,
} from "@/lib/auth/onboarding-gate";
import { getSafeRedirectPath } from "@/lib/auth/redirect-path";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import {
  LEGACY_LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
} from "@/lib/locale";
import { getServerSession } from "@/lib/server/auth";

const STATIC_ASSET_EXTENSION_PATTERN =
  /\.(?:svg|png|jpg|jpeg|gif|webp|ico|js|css|woff2?|map|txt|xml|json)$/iu;

interface CookieRecord {
  name: string;
  options?: CookieSerializeOptions;
  value: string;
}

function appendSetCookie(headers: Headers, cookie: CookieRecord) {
  headers.append(
    "Set-Cookie",
    serialize(cookie.name, cookie.value, {
      path: "/",
      sameSite: "lax",
      ...cookie.options,
    })
  );
}

function createRedirectResponse(url: URL, cookies: CookieRecord[]): Response {
  const headers = new Headers({ Location: url.toString() });
  for (const cookie of cookies) {
    appendSetCookie(headers, cookie);
  }
  return new Response(null, { status: 302, headers });
}

function onboardingPathFor(target: string): string {
  return target === "/"
    ? ONBOARDING_PATH
    : `${ONBOARDING_PATH}?redirectTo=${encodeURIComponent(target)}`;
}

/**
 * Locale cookie writes for this response: the current-name cookie when its
 * value differs from the resolved locale, plus expiry of the legacy cookie
 * if present.
 */
function localeCookiesFor(cookies: Cookies, locale: Locale): CookieRecord[] {
  const records: CookieRecord[] = [];
  if (cookies[LOCALE_COOKIE_NAME] !== locale) {
    records.push({
      name: LOCALE_COOKIE_NAME,
      value: locale,
      options: { maxAge: LOCALE_COOKIE_MAX_AGE },
    });
  }
  if (cookies[LEGACY_LOCALE_COOKIE_NAME] !== undefined) {
    records.push({
      name: LEGACY_LOCALE_COOKIE_NAME,
      value: "",
      options: { maxAge: 0 },
    });
  }
  return records;
}

function getLocaleFromRequest(cookies: Cookies, pathname: string): Locale {
  for (const locale of routing.locales) {
    if (pathname.startsWith(`/${locale}/`) || pathname === `/${locale}`) {
      return locale;
    }
  }

  const cookieLocale =
    cookies[LOCALE_COOKIE_NAME] ?? cookies[LEGACY_LOCALE_COOKIE_NAME];
  if (cookieLocale && routing.locales.includes(cookieLocale as Locale)) {
    return cookieLocale as Locale;
  }

  // No Accept-Language fallback: SSR renders from the cookie alone, so a
  // first visit renders the default locale. Writing the cookie from the
  // browser language here made the *second* page switch language on its own.
  return routing.defaultLocale;
}

export function shouldSkipRequestMiddleware(pathname: string): boolean {
  // Better Auth owns /api/auth/* cookies. Rebuilding its response to add the
  // locale cookie dropped the session cookie under the Node dev server.
  if (
    pathname.startsWith("/api/auth/") ||
    pathname.startsWith("/_build") ||
    pathname.startsWith("/assets") ||
    pathname.startsWith("/node_modules")
  ) {
    return true;
  }

  return STATIC_ASSET_EXTENSION_PATTERN.test(pathname);
}

/**
 * Locale middleware sets the locale cookie (LOCALE_COOKIE_NAME) when it
 * changes and expires the legacy NEXT_LOCALE cookie.
 * `/en` and other public path aliases redirect in `canonicalHostRedirectResponse`
 * so host and path changes stay on one response.
 * Auth middleware (signed-in redirect away from /user/auth, onboarding gate)
 * is also here because it needs to set cookies on redirect responses.
 *
 * Cookie handling for auth API routes (/api/auth/*) is now entirely handled
 * by better-auth's built-in handler (via tanstackStartCookies plugin).
 * No manual Set-Cookie merging needed — that was the source of the duplicate
 * cookie bug that caused sessions to be lost on refresh.
 */
export function applyLocaleMiddleware(
  request: Request,
  pathname: string
): CookieRecord[] {
  const cookies = parse(request.headers.get("cookie") ?? "");
  return localeCookiesFor(cookies, getLocaleFromRequest(cookies, pathname));
}

async function isUsernameClaimed(userId: string): Promise<boolean> {
  const [profile] = await getDb()
    .select({ claimedAt: users.usernameClaimedAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return Boolean(profile?.claimedAt);
}

export async function applyAuthMiddleware(
  request: Request,
  pathname: string,
  localeCookies: CookieRecord[]
): Promise<Response | { cookies: CookieRecord[] }> {
  const pendingCookies: CookieRecord[] = [...localeCookies];

  // Server functions and API routes never get a redirect here: they are
  // onboarding-exempt and are not the sign-in page. Skip the session lookup so
  // each call (several per client navigation) saves its DB round trips.
  if (pathname.startsWith("/_serverFn/") || pathname.startsWith("/api/")) {
    return { cookies: pendingCookies };
  }

  try {
    const session = await getServerSession();
    const requestUrl = new URL(request.url);
    const hasSession = Boolean(session?.user);
    const usernameClaimed = session?.user
      ? await isUsernameClaimed(session.user.id)
      : false;

    // Signed-in users skip the sign-in page. New users go to onboarding first.
    if (hasSession && pathname.startsWith(AUTH_PATH)) {
      const target = getSafeRedirectPath(
        requestUrl.searchParams.get("redirectTo")
      );
      const destination = usernameClaimed ? target : onboardingPathFor(target);
      return createRedirectResponse(
        new URL(destination, requestUrl.origin),
        pendingCookies
      );
    }

    const redirect = resolveOnboardingRedirect({
      method: request.method,
      pathname,
      search: requestUrl.search,
      hasSession,
      usernameClaimed,
    });
    if (redirect) {
      return createRedirectResponse(
        new URL(redirect, requestUrl.origin),
        pendingCookies
      );
    }
  } catch (error) {
    console.error("[request-middleware] auth error:", error);
  }

  return { cookies: pendingCookies };
}

/**
 * Merge locale/auth cookies into a route handler's response.
 *
 * This is ONLY for locale cookies (LOCALE_COOKIE_NAME) —
 * NOT for auth session cookies. better-auth's tanstackStartCookies plugin
 * handles session cookies internally via the /api/auth/* catch-all route.
 *
 * The previous implementation used `new Headers(response.headers)` which
 * collapses multiple Set-Cookie values into a single comma-joined header
 * (per Fetch API spec), corrupting cookies. This version avoids that by
 * using getSetCookie() to preserve them as separate entries.
 */
export function withResponseCookies(
  response: Response,
  cookies: CookieRecord[]
): Response {
  if (cookies.length === 0) {
    return response;
  }

  const headers = new Headers();
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() !== "set-cookie") {
      headers.set(key, value);
    }
  });
  // Preserve existing Set-Cookie headers as-is
  for (const existing of response.headers.getSetCookie()) {
    headers.append("Set-Cookie", existing);
  }
  // Append new cookies (locale)
  for (const cookie of cookies) {
    appendSetCookie(headers, cookie);
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
