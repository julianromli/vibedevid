import { DrizzleQueryError } from "drizzle-orm/errors";
import { describe, expect, it } from "vitest";
import { isPgUniqueViolation } from "@/lib/slug";

describe("isPgUniqueViolation", () => {
  it("detects a bare postgres error", () => {
    expect(isPgUniqueViolation({ code: "23505" })).toBe(true);
  });

  it("detects a postgres error wrapped by drizzle", () => {
    const pgError = Object.assign(new Error("duplicate key"), {
      code: "23505",
    });
    const wrapped = new DrizzleQueryError("insert ...", [], pgError);
    expect(isPgUniqueViolation(wrapped)).toBe(true);
  });

  it.each([
    null,
    undefined,
    "23505",
    { code: "23503" },
    { cause: { code: "23503" } },
  ])("ignores %j", (value) => {
    expect(isPgUniqueViolation(value)).toBe(false);
  });
});
