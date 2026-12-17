import { describe, expect, it } from "vitest";
import { getSafeRedirectPath } from "@/lib/auth/redirect-path";

describe("getSafeRedirectPath", () => {
  it("keeps same-origin paths with query and hash", () => {
    expect(getSafeRedirectPath("/project/list?sort=new#top")).toBe(
      "/project/list?sort=new#top"
    );
  });

  it.each([
    null,
    undefined,
    "",
    "   ",
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "/\t/evil.com",
    "/\n/evil.com",
    "/\r/evil.com",
    "/user/auth",
    "/user/auth?redirectTo=/x",
    "/user/onboarding",
  ])("rejects %j", (value) => {
    expect(getSafeRedirectPath(value)).toBe("/");
  });
});
