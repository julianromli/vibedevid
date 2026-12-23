import { newAccountEmailError } from "@/lib/auth/email-domain";
import {
  OTP_RATE_LIMITS,
  OTP_SEND_PATH,
  OTP_SIGN_IN_PATH,
} from "@/lib/auth/otp-config";

/** Same contract as `consumeWindowedRateLimit`. */
type ConsumeRateLimit = (
  bucket: string,
  limit: number,
  windowMs: number
) => Promise<{ allowed: boolean; retryAfterSeconds: number }>;

interface OtpGuardError {
  code: string;
  domain?: string;
  message: string;
  retryAfterSeconds?: number;
  status: "BAD_REQUEST" | "TOO_MANY_REQUESTS" | "SERVICE_UNAVAILABLE";
}

interface GuardInput {
  /** Exact addresses allowed to create an account outside the domain list. */
  allowedEmails?: ReadonlySet<string>;
  body: unknown;
  consume: ConsumeRateLimit;
  emailConfigured: boolean;
  ip: string;
  path: string | undefined;
  userExists: (email: string) => Promise<boolean>;
}

function tooManyRequests(
  code: "OTP_RESEND_COOLDOWN" | "OTP_SEND_LIMIT" | "OTP_VERIFY_LIMIT",
  message: string,
  retryAfterSeconds: number
): OtpGuardError {
  return { status: "TOO_MANY_REQUESTS", code, message, retryAfterSeconds };
}

/** Resend cooldown, then hourly caps per email and per IP. */
async function checkOtpSendLimits(
  email: string,
  ip: string,
  consume: ConsumeRateLimit
): Promise<OtpGuardError | null> {
  const { resendCooldown, sendPerEmail, sendPerIp } = OTP_RATE_LIMITS;
  const message = "Too many code requests. Try again later.";

  const cooldown = await consume(
    `otp-cooldown:${email}`,
    resendCooldown.limit,
    resendCooldown.windowMs
  );
  if (!cooldown.allowed) {
    return tooManyRequests(
      "OTP_RESEND_COOLDOWN",
      message,
      cooldown.retryAfterSeconds
    );
  }

  const perEmail = await consume(
    `otp-send-email:${email}`,
    sendPerEmail.limit,
    sendPerEmail.windowMs
  );
  if (!perEmail.allowed) {
    return tooManyRequests(
      "OTP_SEND_LIMIT",
      message,
      perEmail.retryAfterSeconds
    );
  }

  const perIp = await consume(
    `otp-send-ip:${ip}`,
    sendPerIp.limit,
    sendPerIp.windowMs
  );
  if (!perIp.allowed) {
    return tooManyRequests("OTP_SEND_LIMIT", message, perIp.retryAfterSeconds);
  }

  return null;
}

function readString(body: unknown, key: string): string | undefined {
  if (!body || typeof body !== "object") {
    return undefined;
  }
  const value = (body as Record<string, unknown>)[key];
  return typeof value === "string" ? value : undefined;
}

/**
 * Checks Better Auth OTP requests before the endpoint runs.
 * Send: email delivery configured, allowlist for new accounts, cooldown and caps.
 * Sign-in: per-IP cap on code checks.
 * Returns null when the request may continue.
 */
export async function guardOtpRequest(
  input: GuardInput
): Promise<OtpGuardError | null> {
  if (input.path === OTP_SEND_PATH) {
    const type = readString(input.body, "type");
    if (type !== "sign-in") {
      return {
        status: "BAD_REQUEST",
        code: "OTP_TYPE_NOT_ALLOWED",
        message: "Only sign-in codes are supported.",
      };
    }
    if (!input.emailConfigured) {
      return {
        status: "SERVICE_UNAVAILABLE",
        code: "EMAIL_NOT_CONFIGURED",
        message: "Email delivery is not configured.",
      };
    }

    const email = readString(input.body, "email")?.trim().toLowerCase() ?? "";
    const domainError = newAccountEmailError(email, {
      existingUser: await input.userExists(email),
      allowedEmails: input.allowedEmails,
    });
    if (domainError?.code === "INVALID_EMAIL") {
      return {
        status: "BAD_REQUEST",
        code: "INVALID_EMAIL",
        message: "Invalid email.",
      };
    }
    if (domainError) {
      return {
        status: "BAD_REQUEST",
        code: "EMAIL_DOMAIN_NOT_ALLOWED",
        message: `Domain ${domainError.domain} is not allowed for new accounts.`,
        domain: domainError.domain,
      };
    }

    return checkOtpSendLimits(email, input.ip, input.consume);
  }

  if (input.path === OTP_SIGN_IN_PATH) {
    // Per-IP cap on code checks. The per-code attempt limit lives in Better Auth.
    const { verifyPerIp } = OTP_RATE_LIMITS;
    const perIp = await input.consume(
      `otp-verify-ip:${input.ip}`,
      verifyPerIp.limit,
      verifyPerIp.windowMs
    );
    if (!perIp.allowed) {
      return tooManyRequests(
        "OTP_VERIFY_LIMIT",
        "Too many attempts. Try again later.",
        perIp.retryAfterSeconds
      );
    }
  }

  return null;
}
