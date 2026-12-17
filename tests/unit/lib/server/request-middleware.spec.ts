import { describe, expect, it, vi } from "vite-plus/test";

vi.mock("@/lib/auth/server", () => ({ getAuth: vi.fn() }));
vi.mock("@/lib/db", () => ({ getDb: vi.fn() }));

const { getAuth } = await import("@/lib/auth/server");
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
  const getSession = vi.fn(async () => null);
  vi.mocked(getAuth).mockReturnValue({ api: { getSession } } as never);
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
  const homeLocale = async (cookie?: string) => {
    const result = await applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/", {
        headers: cookie ? { cookie } : {},
      }),
      "/"
    );
    if (result instanceof Response) {
      throw new Error("unexpected response");
    }
    return result.localeCookies[0]?.value;
  };

  it("defaults to Indonesian", async () => {
    expect(await homeLocale()).toBe("id");
  });

  it("keeps a locale the visitor chose (/en redirects here with the cookie set)", async () => {
    expect(await homeLocale("vibedev_locale=en")).toBe("en");
  });

  it("ignores unknown cookie values", async () => {
    expect(await homeLocale("vibedev_locale=fr")).toBe("id");
  });
});

describe("legacy locale cookie migration", () => {
  it("carries NEXT_LOCALE over to the new cookie and expires the old one", async () => {
    const result = await applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/blog", {
        headers: { cookie: "NEXT_LOCALE=en" },
      }),
      "/blog"
    );
    if (result instanceof Response) {
      throw new Error("unexpected response");
    }
    expect(result.localeCookies).toEqual([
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
  const firstVisitLocale = async (headers: Record<string, string>) => {
    const result = await applyLocaleMiddleware(
      new Request("https://vibedeveloper.id/blog", { headers }),
      "/blog"
    );
    if (result instanceof Response) {
      throw new Error("unexpected response");
    }
    return result.localeCookies[0]?.value;
  };

  // SSR renders from the cookie only, so the cookie must match what the first
  // page rendered (the default) instead of the browser language.
  it("ignores Accept-Language so the next page does not switch language", async () => {
    expect(
      await firstVisitLocale({ "accept-language": "en-US,en;q=0.9" })
    ).toBe("id");
  });

  it("still keeps a chosen locale", async () => {
    expect(
      await firstVisitLocale({
        "accept-language": "en-US",
        cookie: "vibedev_locale=en",
      })
    ).toBe("en");
  });
});
