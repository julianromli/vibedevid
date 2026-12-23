import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("@/lib/server/auth", () => ({
  getServerSession: vi.fn(async () => null),
}));
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));

const { getServerSession } = await import("@/lib/server/auth");
const {
  applyAuthMiddleware,
  applyLocaleMiddleware,
  shouldSkipRequestMiddleware,
} = await import("@/lib/server/request-middleware");

describe("shouldSkipRequestMiddleware", () => {
  it("leaves Better Auth responses alone so the session cookie survives", () => {
    expect(shouldSkipRequestMiddleware("/api/auth/sign-in/email-otp")).toBe(
      true
    );
    expect(shouldSkipRequestMiddleware("/api/auth/get-session")).toBe(true);
  });

  it("still runs for pages and other API routes", () => {
    expect(shouldSkipRequestMiddleware("/")).toBe(false);
    expect(shouldSkipRequestMiddleware("/user/onboarding")).toBe(false);
    expect(shouldSkipRequestMiddleware("/api/ai/completion")).toBe(false);
  });

  it("skips static assets", () => {
    expect(shouldSkipRequestMiddleware("/assets/app.js")).toBe(true);
    expect(shouldSkipRequestMiddleware("/favicon.ico")).toBe(true);
  });
});

describe("applyAuthMiddleware", () => {
  const getSession = vi.mocked(getServerSession);
  const request = (path: string) =>
    new Request(`https://vibedeveloper.id${path}`);

  it("skips the session lookup for server functions and API routes", async () => {
    getSession.mockClear();
    await applyAuthMiddleware(request("/_serverFn/abc"), "/_serverFn/abc", []);
    await applyAuthMiddleware(
      request("/api/uploadthing"),
      "/api/uploadthing",
      []
    );
    expect(getSession).not.toHaveBeenCalled();
  });

  it("still resolves the session for pages", async () => {
    getSession.mockClear();
    await applyAuthMiddleware(request("/project/list"), "/project/list", []);
    expect(getSession).toHaveBeenCalledTimes(1);
  });
});

describe("applyLocaleMiddleware on the homepage", () => {
  const homeCookies = (cookie?: string) =>
    applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/", {
        headers: cookie ? { cookie } : {},
      }),
      "/"
    );

  it("defaults to Indonesian", () => {
    expect(homeCookies()[0]?.value).toBe("id");
  });

  it("keeps a locale the visitor chose without rewriting the cookie", () => {
    expect(homeCookies("vibedev_locale=en")).toEqual([]);
  });

  it("replaces unknown cookie values with the default", () => {
    expect(homeCookies("vibedev_locale=fr")).toEqual([
      expect.objectContaining({ name: "vibedev_locale", value: "id" }),
    ]);
  });
});

describe("legacy locale cookie migration", () => {
  it("carries NEXT_LOCALE over to the new cookie and expires the old one", () => {
    const cookies = applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/blog", {
        headers: { cookie: "NEXT_LOCALE=en" },
      }),
      "/blog"
    );
    expect(cookies).toEqual([
      expect.objectContaining({ name: "vibedev_locale", value: "en" }),
      expect.objectContaining({
        name: "NEXT_LOCALE",
        value: "",
        options: { maxAge: 0 },
      }),
    ]);
  });
});

describe("first visit locale", () => {
  const firstVisitCookies = (headers: Record<string, string>) =>
    applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/blog", { headers }),
      "/blog"
    );

  // SSR renders from the cookie only, so the cookie must match what the first
  // page rendered (the default) instead of the browser language.
  it("ignores Accept-Language so the next page does not switch language", () => {
    expect(
      firstVisitCookies({ "accept-language": "en-US,en;q=0.9" })[0]?.value
    ).toBe("id");
  });

  it("still keeps a chosen locale", () => {
    expect(
      firstVisitCookies({
        "accept-language": "en-US",
        cookie: "vibedev_locale=en",
      })
    ).toEqual([]);
  });
});
