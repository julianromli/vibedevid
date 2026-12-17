"use client";

import { Link } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { Trans, useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { EmailError } from "@/hooks/use-email-otp-flow";
import { OTP_CONFIG } from "@/lib/auth/otp-config";
import { cn } from "@/lib/utils";
import {
  AuthHeading,
  AuthLogo,
  AuthSubtitle,
  authInputClassName,
  authPrimaryButtonClassName,
} from "./auth-card";
import { FieldMessage } from "./field-message";

const MESSAGE_ID = "email-message";

type AuthT = ReturnType<typeof useTranslation<"auth">>["t"];

function getEmailMessage(t: AuthT, error: EmailError | null): string | null {
  if (!error) {
    return null;
  }
  if (error.key === "emailDomain") {
    return t("errors.emailDomain", { domain: error.domain });
  }
  if (error.key === "codeExpiredBody") {
    return t("errors.codeExpiredBody", {
      minutes: OTP_CONFIG.expiresInSeconds / 60,
    });
  }
  return t(`errors.${error.key}`);
}

export function EmailStep({
  email,
  error,
  sending,
  onChange,
  onSubmit,
}: {
  email: string;
  error: EmailError | null;
  sending: boolean;
  onChange: (value: string) => void;
  onSubmit: () => Promise<boolean>;
}) {
  const { t } = useTranslation("auth");
  const inputRef = useRef<HTMLInputElement>(null);

  // Desktop only: on touch the keyboard would cover the page. Coming back from
  // step 2 with an email, focus so it can be edited. type="email" inputs throw
  // on setSelectionRange, so only focus.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    const cameBack = input.value.length > 0;
    if (!(cameBack || window.matchMedia("(pointer: fine)").matches)) {
      return;
    }
    input.focus();
  }, []);

  const message = getEmailMessage(t, error);

  return (
    <div className="animate-auth-step-in">
      <AuthLogo />
      <AuthHeading>{t("email.title")}</AuthHeading>
      <AuthSubtitle>{t("email.subtitle")}</AuthSubtitle>

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          const ok = await onSubmit();
          if (!ok) {
            inputRef.current?.focus();
          }
        }}
      >
        <div className="space-y-2">
          <Label className="text-sm font-medium" htmlFor="email">
            {t("email.label")}
          </Label>
          <Input
            aria-describedby={message ? MESSAGE_ID : undefined}
            aria-invalid={
              error && error.key !== "codeExpiredBody" ? true : undefined
            }
            autoCapitalize="none"
            autoComplete="email"
            className={authInputClassName}
            enterKeyHint="send"
            id="email"
            inputMode="email"
            name="email"
            onChange={(event) => onChange(event.target.value)}
            placeholder={t("email.placeholder")}
            readOnly={sending}
            ref={inputRef}
            spellCheck={false}
            type="email"
            value={email}
          />
          {message ? (
            <FieldMessage
              id={MESSAGE_ID}
              tone={error?.key === "codeExpiredBody" ? "info" : "error"}
            >
              {message}
            </FieldMessage>
          ) : null}
        </div>

        <Button
          aria-busy={sending || undefined}
          className={cn(authPrimaryButtonClassName)}
          disabled={sending}
          type="submit"
        >
          {sending ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              {t("email.sending")}
            </>
          ) : (
            t("email.submit")
          )}
        </Button>
      </form>

      <p className="text-muted-foreground mt-6 text-center text-xs">
        <Trans
          components={{
            link: (
              // py-3.5 grows the hit area to 44px without moving the line.
              <Link
                className="hover:text-foreground focus-visible:outline-ring rounded-sm py-3.5 underline underline-offset-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                to="/terms-of-service"
              />
            ),
          }}
          i18nKey="email.terms"
          t={t}
        />
      </p>
    </div>
  );
}
