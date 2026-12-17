type SocialPlatform = "github" | "x" | "instagram" | "threads";

const SOCIAL_HOSTS: Record<SocialPlatform, string[]> = {
  github: ["github.com", "www.github.com"],
  x: ["x.com", "www.x.com", "twitter.com", "www.twitter.com"],
  instagram: ["instagram.com", "www.instagram.com"],
  threads: ["threads.net", "www.threads.net"],
};

const SOCIAL_BASE_URLS: Record<SocialPlatform, string> = {
  github: "https://github.com/",
  x: "https://x.com/",
  instagram: "https://instagram.com/",
  threads: "https://www.threads.net/@",
};

const URL_WITH_SCHEME_PATTERN = /^[a-z][a-z\d+.-]*:\/\//iu;
const LEADING_AT_PATTERN = /^@+/u;
const LEADING_SLASH_PATTERN = /^\/+/u;
const PATH_TERMINATOR_PATTERN = /[/?#]/u;

function parseHttpUrl(value: string): URL | null {
  const withScheme = URL_WITH_SCHEME_PATTERN.test(value)
    ? value
    : `https://${value}`;

  try {
    const url = new URL(withScheme);
    return url.protocol === "http:" || url.protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

function looksLikeSocialUrl(value: string, platform: SocialPlatform): boolean {
  if (URL_WITH_SCHEME_PATTERN.test(value) || value.startsWith("www.")) {
    return true;
  }

  return SOCIAL_HOSTS[platform].some(
    (host) => value === host || value.startsWith(`${host}/`)
  );
}

function isPlatformHost(platform: SocialPlatform, hostname: string): boolean {
  return SOCIAL_HOSTS[platform].includes(hostname.toLowerCase());
}

function normalizeHandle(value: string): string {
  return (
    value
      .trim()
      .replace(LEADING_AT_PATTERN, "")
      .replace(LEADING_SLASH_PATTERN, "")
      .split(PATH_TERMINATOR_PATTERN)[0]
      ?.replace(LEADING_AT_PATTERN, "") || ""
  );
}

function extractHandleFromUrl(url: URL): string {
  return normalizeHandle(
    decodeURIComponent(url.pathname).replace(LEADING_SLASH_PATTERN, "")
  );
}

export function normalizeProfileWebsiteUrl(
  input: string | null | undefined
): string {
  const value = input?.trim();
  if (!value) {
    return "";
  }

  const url = parseHttpUrl(value);
  return url?.toString() || "";
}

export function normalizeProfileSocialUrl(
  platform: SocialPlatform,
  input: string | null | undefined
): string {
  const value = input?.trim();
  if (!value) {
    return "";
  }

  if (looksLikeSocialUrl(value, platform)) {
    const url = parseHttpUrl(value);
    if (!url) {
      return "";
    }

    if (isPlatformHost(platform, url.hostname)) {
      const handle = extractHandleFromUrl(url);
      return handle ? `${SOCIAL_BASE_URLS[platform]}${handle}` : "";
    }

    return url.toString();
  }

  const handle = normalizeHandle(value);
  return handle ? `${SOCIAL_BASE_URLS[platform]}${handle}` : "";
}
