/**
 * Favicon URL helpers
 */

const DEFAULT_FAVICON = "/default-favicon.svg";

const DIGITS_ONLY_PATTERN = /^\d+$/u;
const DOT_PATTERN = /\./gu;

/**
 * The origin of a URL whose hostname looks like a real domain (has a dot and
 * is not all digits), else null. A missing protocol defaults to https.
 */
function extractDomain(url: string): string | null {
  const trimmed = url.trim();
  if (trimmed.length < 4) {
    return null;
  }

  try {
    const { hostname, origin } = new URL(
      trimmed.startsWith("http") ? trimmed : `https://${trimmed}`
    );
    if (
      !hostname.includes(".") ||
      DIGITS_ONLY_PATTERN.test(hostname.replace(DOT_PATTERN, ""))
    ) {
      return null;
    }
    return origin;
  } catch {
    return null;
  }
}

/**
 * Google's favicon service URL for a website. Used for the form preview and as
 * the stored favicon when the user did not enter one. No request is made here.
 */
export function getFaviconUrl(websiteUrl: string): string {
  if (!websiteUrl) {
    return DEFAULT_FAVICON;
  }

  const domain = extractDomain(websiteUrl);
  if (!domain) {
    return DEFAULT_FAVICON;
  }

  // Use Google's favicon service for reliable client-side fetching
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
}
