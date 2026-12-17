import type { SQL } from "drizzle-orm";
import { PgDialect } from "drizzle-orm/pg-core";
import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const state = vi.hoisted(() => ({
  calls: [] as string[],
  values: undefined as Record<string, unknown> | undefined,
  set: undefined as Record<string, unknown> | undefined,
  returnedCount: 1,
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => {
      state.calls.push("select");
      throw new Error("consumeRateLimit must not read before writing");
    },
    update: () => {
      state.calls.push("update");
      throw new Error("consumeRateLimit must not issue a separate UPDATE");
    },
    insert: () => {
      state.calls.push("insert");
      const chain = {
        values: (values: Record<string, unknown>) => {
          state.values = values;
          return chain;
        },
        onConflictDoUpdate: (config: { set: Record<string, unknown> }) => {
          state.set = config.set;
          return chain;
        },
        returning: () =>
          Promise.resolve([
            { count: state.returnedCount, windowStart: new Date() },
          ]),
      };
      return chain;
    },
  }),
}));

const { consumeRateLimit, consumeWindowedRateLimit } = await import(
  "@/lib/server/rate-limit"
);

const dialect = new PgDialect();
const render = (value: unknown) => dialect.sqlToQuery(value as SQL).sql;
const params = (value: unknown) => dialect.sqlToQuery(value as SQL).params;

describe("consumeRateLimit (Postgres)", () => {
  beforeEach(() => {
    state.calls = [];
    state.values = undefined;
    state.set = undefined;
    state.returnedCount = 1;
  });

  it("uses one atomic upsert keyed on the clock-aligned window", async () => {
    const windowMs = 60_000;
    const now = 1_700_000_012_345;

    await expect(consumeRateLimit("b", 2, windowMs, now)).resolves.toBe(true);

    expect(state.calls).toEqual(["insert"]);
    expect(state.values).toEqual({
      bucket: "b",
      count: 1,
      windowStart: new Date(now - (now % windowMs)),
    });
    expect(render(state.set?.count)).toBe(
      'CASE WHEN "rate_limit_buckets"."window_start" = excluded.window_start THEN "rate_limit_buckets"."count" + 1 ELSE 1 END'
    );
    expect(render(state.set?.windowStart)).toBe("excluded.window_start");
  });

  it("allows up to the limit and blocks past it", async () => {
    state.returnedCount = 2;
    await expect(consumeRateLimit("b", 2, 60_000)).resolves.toBe(true);
    state.returnedCount = 3;
    await expect(consumeRateLimit("b", 2, 60_000)).resolves.toBe(false);
  });
});

describe("consumeWindowedRateLimit (Postgres)", () => {
  beforeEach(() => {
    state.calls = [];
    state.set = undefined;
    state.returnedCount = 1;
  });

  // postgres-js rejects a Date bound through a raw `sql` param
  // (ERR_INVALID_ARG_TYPE), which silently forced the in-memory fallback.
  it("binds no raw Date objects in its SQL expressions", async () => {
    await consumeWindowedRateLimit("otp", 1, 60_000, 1_700_000_000_000);

    expect(state.calls).toEqual(["insert"]);
    const bound = [
      ...params(state.set?.count),
      ...params(state.set?.windowStart),
    ];
    expect(bound.some((value) => value instanceof Date)).toBe(false);
    expect(bound).toContain("2023-11-14T22:13:20.000Z");
  });
});
