import { beforeEach, describe, expect, it, vi } from "vite-plus/test";
import { guardOtpRequest } from "@/lib/auth/otp-request-guard";
import {
  consumeWindowedRateLimit,
  resetRateLimitMemoryForTests,
} from "@/lib/server/rate-limit";

vi.mock("@/lib/db", () => ({
  getDb: () => {
    throw new Error("rate_limit_buckets is missing");
  },
}));

const allow = vi.fn(async () => ({ allowed: true, retryAfterSeconds: 0 }));
const deny = async () => ({ allowed: false, retryAfterSeconds: 37 });

function send(
  email: string,
  overrides: Partial<Parameters<typeof guardOtpRequest>[0]> = {}
) {
  return guardOtpRequest({
    path: "/email-otp/send-verification-otp",
    body: { email, type: "sign-in" },
    ip: "1.1.1.1",
    emailConfigured: true,
    userExists: async () => false,
    consume: allow,
    ...overrides,
  });
}

describe("guardOtpRequest on send", () => {
  it("allows a new Gmail address", async () => {
    await expect(send("new@gmail.com")).resolves.toBeNull();
  });

  it("blocks a new account on a domain outside the allowlist", async () => {
    await expect(send("new@company.co")).resolves.toMatchObject({
      status: "BAD_REQUEST",
      code: "EMAIL_DOMAIN_NOT_ALLOWED",
      domain: "company.co",
    });
  });

  it("lets an exact allowed address on another domain get a code", async () => {
    const allowedEmails = new Set(["faiz@mail.grokbot.com"]);
    await expect(
      send("faiz@mail.grokbot.com", { allowedEmails })
    ).resolves.toBeNull();
    await expect(
      send("qa@mail.grokbot.com", { allowedEmails })
    ).resolves.toMatchObject({
      code: "EMAIL_DOMAIN_NOT_ALLOWED",
    });
  });

  it("lets an existing user on any domain get a code", async () => {
    await expect(
      send("old@company.co", { userExists: async () => true })
    ).resolves.toBeNull();
  });

  it("refuses to pretend to send when email delivery is missing", async () => {
    await expect(
      send("new@gmail.com", { emailConfigured: false })
    ).resolves.toMatchObject({
      status: "SERVICE_UNAVAILABLE",
      code: "EMAIL_NOT_CONFIGURED",
    });
  });

  it("only issues sign-in codes", async () => {
    await expect(
      send("new@gmail.com", {
        body: { email: "new@gmail.com", type: "forget-password" },
      })
    ).resolves.toMatchObject({ code: "OTP_TYPE_NOT_ALLOWED" });
  });

  it("returns the cooldown when the rate limit blocks", async () => {
    await expect(
      send("new@gmail.com", { consume: deny })
    ).resolves.toMatchObject({
      status: "TOO_MANY_REQUESTS",
      code: "OTP_RESEND_COOLDOWN",
      retryAfterSeconds: 37,
    });
  });
});

describe("guardOtpRequest on sign-in", () => {
  it("caps code checks per IP", async () => {
    const input = {
      path: "/sign-in/email-otp",
      body: { email: "a@gmail.com", otp: "123456" },
      ip: "1.1.1.1",
      emailConfigured: true,
      userExists: async () => true,
    };
    await expect(
      guardOtpRequest({ ...input, consume: allow })
    ).resolves.toBeNull();
    await expect(
      guardOtpRequest({ ...input, consume: deny })
    ).resolves.toMatchObject({
      code: "OTP_VERIFY_LIMIT",
    });
  });

  it("ignores other auth paths", async () => {
    await expect(
      guardOtpRequest({
        path: "/get-session",
        body: undefined,
        ip: "1.1.1.1",
        emailConfigured: false,
        userExists: async () => false,
        consume: deny,
      })
    ).resolves.toBeNull();
  });
});

// Limit behaviour against the real windowed limiter (memory fallback, since
// the database is unavailable here) on a controllable clock.
function sendLimit(input: {
  email: string;
  ip: string;
  consume: Parameters<typeof guardOtpRequest>[0]["consume"];
}) {
  return guardOtpRequest({
    path: "/email-otp/send-verification-otp",
    body: { email: input.email, type: "sign-in" },
    ip: input.ip,
    emailConfigured: true,
    userExists: async () => false,
    consume: input.consume,
  });
}

function verifyLimit(input: {
  ip: string;
  consume: Parameters<typeof guardOtpRequest>[0]["consume"];
}) {
  return guardOtpRequest({
    path: "/sign-in/email-otp",
    body: { email: "a@gmail.com", otp: "123456" },
    ip: input.ip,
    emailConfigured: true,
    userExists: async () => true,
    consume: input.consume,
  });
}

const T0 = 1_800_000_000_000;

function clock(start: number) {
  let now = start;
  return {
    consume: (bucket: string, limit: number, windowMs: number) =>
      consumeWindowedRateLimit(bucket, limit, windowMs, now),
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe("OTP send limits", () => {
  beforeEach(() => {
    resetRateLimitMemoryForTests();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("enforces a 60s resend cooldown per email and reports the time left", async () => {
    const c = clock(T0 + 59_000); // not aligned to a minute boundary on purpose
    await expect(
      sendLimit({
        email: "a@gmail.com",
        ip: "1.1.1.1",
        consume: c.consume,
      })
    ).resolves.toBeNull();
    c.advance(18_000);
    await expect(
      sendLimit({
        email: "a@gmail.com",
        ip: "1.1.1.1",
        consume: c.consume,
      })
    ).resolves.toMatchObject({
      code: "OTP_RESEND_COOLDOWN",
      retryAfterSeconds: 42,
    });
    c.advance(42_000);
    await expect(
      sendLimit({
        email: "a@gmail.com",
        ip: "1.1.1.1",
        consume: c.consume,
      })
    ).resolves.toBeNull();
  });

  it("caps sends per email per hour", async () => {
    const c = clock(T0);
    for (let i = 0; i < 5; i += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: each call consumes the shared rate-limit bucket and the clock advances between calls, so order matters
      await expect(
        sendLimit({
          email: "b@gmail.com",
          ip: `2.2.2.${i}`,
          consume: c.consume,
        })
      ).resolves.toBeNull();
      c.advance(61_000);
    }
    // 5 sends, 61s apart: the hour started 305s ago.
    await expect(
      sendLimit({
        email: "b@gmail.com",
        ip: "2.2.2.9",
        consume: c.consume,
      })
    ).resolves.toMatchObject({
      code: "OTP_SEND_LIMIT",
      retryAfterSeconds: 3600 - 305,
    });
  });

  it("caps sends per IP per hour across emails", async () => {
    const c = clock(T0);
    for (let i = 0; i < 20; i += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: each call consumes the shared rate-limit bucket and the clock advances between calls, so order matters
      await expect(
        sendLimit({
          email: `u${i}@gmail.com`,
          ip: "3.3.3.3",
          consume: c.consume,
        })
      ).resolves.toBeNull();
    }
    await expect(
      sendLimit({
        email: "u99@gmail.com",
        ip: "3.3.3.3",
        consume: c.consume,
      })
    ).resolves.toMatchObject({
      code: "OTP_SEND_LIMIT",
      retryAfterSeconds: 3600,
    });
  });

  it("treats email case as the same bucket", async () => {
    const c = clock(T0);
    await sendLimit({
      email: "Case@Gmail.com",
      ip: "4.4.4.4",
      consume: c.consume,
    });
    await expect(
      sendLimit({
        email: "case@gmail.com",
        ip: "4.4.4.5",
        consume: c.consume,
      })
    ).resolves.toMatchObject({
      code: "OTP_RESEND_COOLDOWN",
      retryAfterSeconds: 60,
    });
  });
});

describe("OTP verify limits", () => {
  beforeEach(() => {
    resetRateLimitMemoryForTests();
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("caps verify calls per IP per 10 minutes", async () => {
    const c = clock(T0);
    for (let i = 0; i < 30; i += 1) {
      // biome-ignore lint/performance/noAwaitInLoops: each call consumes the shared rate-limit bucket and the clock advances between calls, so order matters
      await expect(
        verifyLimit({ ip: "5.5.5.5", consume: c.consume })
      ).resolves.toBeNull();
    }
    await expect(
      verifyLimit({ ip: "5.5.5.5", consume: c.consume })
    ).resolves.toMatchObject({
      code: "OTP_VERIFY_LIMIT",
      retryAfterSeconds: 600,
    });
    c.advance(600_000);
    await expect(
      verifyLimit({ ip: "5.5.5.5", consume: c.consume })
    ).resolves.toBeNull();
  });
});
