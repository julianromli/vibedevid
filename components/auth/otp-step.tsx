"use client";

import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSeparator,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import type { CodeMessage, CodeStatus } from "@/hooks/use-email-otp-flow";
import { OTP_CONFIG } from "@/lib/auth/otp-config";
import { formatCountdown } from "@/lib/auth/otp-flow";
import { cn } from "@/lib/utils";
import {
  AuthHeading,
  AuthSubtitle,
  authPrimaryButtonClassName,
  authWaitingButtonClassName,
} from "./auth-card";
import { FieldMessage } from "./field-message";

const MESSAGE_ID = "code-message";
const NON_DIGITS = /\D/gu;
const MINUTES = OTP_CONFIG.expiresInSeconds / 60;
const SHAKE_KEYFRAMES: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-4px)" },
  { transform: "translateX(4px)" },
  { transform: "translateX(-2px)" },
  { transform: "translateX(0)" },
];

type AuthT = ReturnType<typeof useTranslation<"auth">>["t"];

function getMessageText(t: AuthT, message: CodeMessage | null): string | null {
  if (!message) {
    return null;
  }
  if (message.kind === "info") {
    return t(`code.${message.key}`);
  }
  if (message.key === "codeWrong") {
    return t("errors.codeWrong", { count: message.count });
  }
  return t(`errors.${message.key}`);
}

function getPrimaryLabel(
  t: AuthT,
  blocked: boolean,
  secondsLeft: number,
  networkError: boolean
): string {
  if (blocked) {
    return secondsLeft > 0
      ? t("code.resendIn", { time: formatCountdown(secondsLeft) })
      : t("code.newCode");
  }
  return networkError ? t("common.retry") : t("code.submit");
}

function ResendLabel({
  t,
  resending,
  coolingDown,
  secondsLeft,
}: {
  t: AuthT;
  resending: boolean;
  coolingDown: boolean;
  secondsLeft: number;
}) {
  if (resending) {
    return <LoadingLabel label={t("code.resending")} />;
  }
  return coolingDown
    ? t("code.resendIn", { time: formatCountdown(secondsLeft) })
    : t("code.resend");
}

function useOtpFocus({
  wrong,
  blocked,
  message,
}: {
  wrong: boolean;
  blocked: boolean;
  message: CodeMessage | null;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const shakeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // Wrong code or a fresh code: focus slot 1. Blocked: focus the primary button.
  // The shake runs on the wrapper through the Web Animations API so the input is
  // never remounted (a remount drops the focus we just set).
  useEffect(() => {
    if (!wrong) {
      return;
    }
    inputRef.current?.focus();
    const node = shakeRef.current;
    if (
      !node ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    node.animate(SHAKE_KEYFRAMES, {
      duration: 240,
      easing: "cubic-bezier(0.23, 1, 0.32, 1)",
    });
  }, [wrong]);
  useEffect(() => {
    if (blocked) {
      primaryRef.current?.focus();
    }
  }, [blocked]);
  useEffect(() => {
    if (message?.kind === "info" && message.key === "resent") {
      inputRef.current?.focus();
    }
  }, [message]);

  return { inputRef, primaryRef, shakeRef };
}

// Live region speaks only at the start and end of the cooldown, not every second.
function useCooldownAnnouncement(t: AuthT, secondsLeft: number): string {
  const [cooldownAnnouncement, setCooldownAnnouncement] = useState("");
  const coolingDown = secondsLeft > 0;
  const wasCooling = useRef(false);
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs only on the cooldown start/end edge; secondsLeft changes every second and must not re-trigger the announcement
  useEffect(() => {
    if (coolingDown && !wasCooling.current) {
      setCooldownAnnouncement(
        t("code.cooldownStart", { seconds: secondsLeft })
      );
    } else if (!coolingDown && wasCooling.current) {
      setCooldownAnnouncement(t("code.cooldownEnd"));
    }
    wasCooling.current = coolingDown;
  }, [coolingDown]);
  return cooldownAnnouncement;
}

function BlockedAlert({ t, status }: { t: AuthT; status: CodeStatus }) {
  return (
    <Alert
      className="border-destructive/40 bg-destructive/10 rounded-xl"
      variant="destructive"
    >
      <AlertTitle className="text-sm font-medium">
        {t(
          status === "locked"
            ? "errors.codeLockedTitle"
            : "errors.codeExpiredTitle"
        )}
      </AlertTitle>
      <AlertDescription className="text-muted-foreground text-sm">
        {status === "locked"
          ? t("errors.codeLockedBody")
          : t("errors.codeExpiredBody", { minutes: MINUTES })}
      </AlertDescription>
    </Alert>
  );
}

function deriveOtpState(
  status: CodeStatus,
  secondsLeft: number,
  resending: boolean,
  message: CodeMessage | null
) {
  const blocked = status === "locked" || status === "expired";
  const verifying = status === "verifying";
  return {
    blocked,
    verifying,
    wrong: status === "wrong",
    waiting: blocked && secondsLeft > 0,
    networkError: message?.kind === "error" && message.key === "network",
    primaryLoading: verifying || (blocked && resending),
  };
}

function LoadingLabel({ label }: { label: string }) {
  return (
    <>
      <Loader2 aria-hidden="true" className="size-4 animate-spin" />
      {label}
    </>
  );
}

function ResendRow({
  t,
  resending,
  coolingDown,
  secondsLeft,
  onResend,
}: {
  t: AuthT;
  resending: boolean;
  coolingDown: boolean;
  secondsLeft: number;
  onResend: () => Promise<boolean>;
}) {
  return (
    <div className="text-muted-foreground mt-4 text-center text-sm">
      {t("code.noCode")}{" "}
      <Button
        aria-busy={resending || undefined}
        className="text-foreground min-h-11 px-1 font-medium tabular-nums"
        disabled={coolingDown || resending}
        onClick={() => void onResend()}
        type="button"
        variant="link"
      >
        <ResendLabel
          coolingDown={coolingDown}
          resending={resending}
          secondsLeft={secondsLeft}
          t={t}
        />
      </Button>
    </div>
  );
}

export function OtpStep({
  email,
  code,
  status,
  message,
  secondsLeft,
  resending,
  sendLimited,
  onChange,
  onVerify,
  onResend,
}: {
  email: string;
  code: string;
  status: CodeStatus;
  message: CodeMessage | null;
  secondsLeft: number;
  resending: boolean;
  sendLimited: boolean;
  onChange: (value: string) => void;
  onVerify: (value?: string) => Promise<"ok" | "incomplete" | "failed">;
  onResend: () => Promise<boolean>;
}) {
  const { t } = useTranslation("auth");
  const { blocked, verifying, wrong, waiting, networkError, primaryLoading } =
    deriveOtpState(status, secondsLeft, resending, message);

  const { inputRef, primaryRef, shakeRef } = useOtpFocus({
    blocked,
    message,
    wrong,
  });

  const coolingDown = secondsLeft > 0;
  const cooldownAnnouncement = useCooldownAnnouncement(t, secondsLeft);

  const submit = async (value?: string) => {
    if (blocked) {
      if (secondsLeft === 0) {
        await onResend();
      }
      return;
    }
    const result = await onVerify(value);
    if (result === "incomplete") {
      inputRef.current?.focus();
    }
  };

  const messageText = getMessageText(t, message);

  const primaryLabel = getPrimaryLabel(t, blocked, secondsLeft, networkError);

  return (
    <div className="animate-auth-step-in">
      <AuthHeading>{t("code.title")}</AuthHeading>
      <AuthSubtitle>
        <Trans
          components={{
            b: <span className="text-foreground font-medium break-all" />,
          }}
          i18nKey="code.subtitle"
          t={t}
          values={{ email, minutes: MINUTES }}
        />
      </AuthSubtitle>

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {blocked ? <BlockedAlert status={status} t={t} /> : null}

        <div>
          <Label className="sr-only" htmlFor="code">
            {t("code.label")}
          </Label>
          <div ref={shakeRef}>
            <InputOTP
              aria-describedby={messageText ? MESSAGE_ID : undefined}
              aria-invalid={wrong || undefined}
              aria-label={t("code.label")}
              autoComplete="one-time-code"
              // Digits stay readable while the code is being checked.
              containerClassName={cn(
                "justify-center",
                verifying && "has-disabled:opacity-100"
              )}
              disabled={verifying || blocked}
              id="code"
              inputMode="numeric"
              maxLength={OTP_CONFIG.length}
              name="code"
              onChange={onChange}
              onComplete={(value: string) => void submit(value)}
              pasteTransformer={(pasted) => pasted.replace(NON_DIGITS, "")}
              pattern={REGEXP_ONLY_DIGITS}
              ref={inputRef}
              value={code}
            >
              <InputOTPGroup>
                {[0, 1, 2].map((index) => (
                  <InputOTPSlot index={index} invalid={wrong} key={index} />
                ))}
              </InputOTPGroup>
              <InputOTPSeparator />
              <InputOTPGroup>
                {[3, 4, 5].map((index) => (
                  <InputOTPSlot index={index} invalid={wrong} key={index} />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </div>
          {messageText ? (
            <FieldMessage
              id={MESSAGE_ID}
              tone={message?.kind === "info" ? "info" : "error"}
            >
              {messageText}
            </FieldMessage>
          ) : null}
        </div>

        <Button
          aria-busy={primaryLoading || undefined}
          aria-disabled={waiting || undefined}
          className={cn(
            authPrimaryButtonClassName,
            waiting && authWaitingButtonClassName
          )}
          disabled={primaryLoading}
          ref={primaryRef}
          type="submit"
        >
          {primaryLoading ? (
            <LoadingLabel
              label={verifying ? t("code.verifying") : t("code.resending")}
            />
          ) : (
            primaryLabel
          )}
        </Button>
      </form>

      {blocked || sendLimited ? null : (
        <ResendRow
          coolingDown={coolingDown}
          onResend={onResend}
          resending={resending}
          secondsLeft={secondsLeft}
          t={t}
        />
      )}

      <p aria-live="polite" className="sr-only">
        {cooldownAnnouncement}
      </p>
    </div>
  );
}
