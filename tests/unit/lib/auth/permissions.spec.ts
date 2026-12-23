import { beforeEach, describe, expect, it, vi } from "vite-plus/test";

const h = vi.hoisted(() => ({
  request: undefined as Request | undefined,
  role: 1 as number | null,
  fail: false,
  queries: 0,
}));

vi.mock("@tanstack/react-start/server", () => ({
  getRequest: () => {
    if (!h.request) {
      throw new Error("No StartEvent found in AsyncLocalStorage");
    }
    return h.request;
  },
}));

vi.mock("@/lib/db", () => ({
  getDb: () => ({
    select: () => ({
      from: () => ({
        where: () => ({
          limit: () => {
            h.queries += 1;
            return h.fail
              ? Promise.reject(new Error("db down"))
              : Promise.resolve([{ role: h.role }]);
          },
        }),
      }),
    }),
  }),
}));

const { getUserRole } = await import("@/lib/auth/permissions");

beforeEach(() => {
  h.request = undefined;
  h.role = 1;
  h.fail = false;
  h.queries = 0;
});

describe("getUserRole request cache", () => {
  it("queries once per user within one request", async () => {
    h.request = new Request("https://vibedeveloper.id/dashboard");
    await expect(getUserRole("u1")).resolves.toBe(1);
    await expect(getUserRole("u1")).resolves.toBe(1);
    expect(h.queries).toBe(1);

    await getUserRole("u2");
    expect(h.queries).toBe(2);
  });

  it("does not share roles across requests", async () => {
    h.request = new Request("https://vibedeveloper.id/a");
    await getUserRole("u1");

    h.request = new Request("https://vibedeveloper.id/b");
    h.role = 0;
    await expect(getUserRole("u1")).resolves.toBe(0);
    expect(h.queries).toBe(2);
  });

  it("does not cache outside a request", async () => {
    await getUserRole("u1");
    await getUserRole("u1");
    expect(h.queries).toBe(2);
  });

  it("retries after a failed lookup in the same request", async () => {
    h.request = new Request("https://vibedeveloper.id/dashboard");
    h.fail = true;
    await expect(getUserRole("u1")).rejects.toThrow("db down");

    h.fail = false;
    await expect(getUserRole("u1")).resolves.toBe(1);
    expect(h.queries).toBe(2);
  });
});
