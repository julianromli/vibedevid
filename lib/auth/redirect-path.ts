/**
 * Safe redirect path validation — prevents open-redirect attacks.
 *
 * Only allows same-origin relative paths. Rejects protocol-relative ("//"),
 * backslash ("/\") and control characters: URL parsers strip tab/CR/LF, so
 * "/\t/evil.com" would otherwise resolve to "https://evil.com/".
 * Paths under "/user/auth" and "/user/onboarding" are also rejected to
 * prevent redirect loops after login.
 */
// biome-ignore lint/suspicious/noControlCharactersInRegex: matching control characters is the point
const UNSAFE_CHARS = /[\u0000-\u001F\u007F\\]/u;
const PROBE_ORIGIN = "https://redirect.invalid";

export function getSafeRedirectPath(
  value: FormDataEntryValue | null | string | undefined
): string {
  if (typeof value !== "string" || !value.trim()) {
    return "/";
  }

  const trimmed = value.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    UNSAFE_CHARS.test(trimmed)
  ) {
    return "/";
  }

  let url: URL;
  try {
    url = new URL(trimmed, PROBE_ORIGIN);
  } catch {
    return "/";
  }
  if (url.origin !== PROBE_ORIGIN) {
    return "/";
  }

  const path = `${url.pathname}${url.search}${url.hash}`;
  if (path.startsWith("/user/auth") || path.startsWith("/user/onboarding")) {
    return "/";
  }
  return path;
}
