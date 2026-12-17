"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { UsernameState } from "@/hooks/use-username-claim";
import { useUsernameClaim } from "@/hooks/use-username-claim";
import type { UsernameError } from "@/lib/username";
import { USERNAME_MAX_LENGTH } from "@/lib/username";
import { cn } from "@/lib/utils";
import {
  AuthHeading,
  AuthLogo,
  AuthSubtitle,
  authInputClassName,
  authPrimaryButtonClassName,
} from "./auth-card";
import type { FieldMessageTone } from "./field-message";
import { FieldMessage } from "./field-message";

const MESSAGE_ID = "username-message";
const SUGGESTIONS_ID = "username-suggestions";

const ERROR_KEY: Record<UsernameError, string> = {
  required: "errors.usernameLength",
  too_short: "errors.usernameLength",
  too_long: "errors.usernameLength",
  invalid_chars: "errors.usernameFormat",
  reserved: "errors.usernameReserved",
};

function UsernameStatusIcon({ kind }: { kind: UsernameState["kind"] }) {
  if (kind === "checking") {
    return <Loader2 className="text-muted-foreground size-4 animate-spin" />;
  }
  if (kind === "available") {
    return <Check className="text-foreground dark:text-primary size-4" />;
  }
  return null;
}

function useMessage(
  state: UsernameState,
  saveError: "generic" | null
): { tone: FieldMessageTone; text: string } {
  const { t } = useTranslation("auth");
  if (saveError) {
    return { tone: "error", text: t("errors.generic") };
  }
  switch (state.kind) {
    case "hint":
      return { tone: "hint", text: t("username.hint") };
    case "invalid":
      return { tone: "error", text: t(ERROR_KEY[state.error]) };
    case "checking":
      return { tone: "hint", text: t("username.checking") };
    case "available":
      return {
        tone: "success",
        text: t("username.available", {
          url: `vibedeveloper.id/${state.username}`,
        }),
      };
    case "taken":
      return {
        tone: "error",
        text: t("errors.usernameTaken", { username: state.username }),
      };
    case "reserved":
      return {
        tone: "error",
        text: t("errors.usernameReserved", { username: state.username }),
      };
    case "checkFailed":
      return { tone: "error", text: t("errors.usernameCheckFailed") };
    default: {
      const unhandled: never = state;
      throw new Error(`Unhandled username state: ${JSON.stringify(unhandled)}`);
    }
  }
}

export function UsernameClaim({
  initialUsername,
  onClaimed,
  onSignOut,
}: {
  initialUsername: string;
  onClaimed: () => void;
  onSignOut: () => void;
}) {
  const { t } = useTranslation("auth");
  const inputRef = useRef<HTMLInputElement>(null);
  const claim = useUsernameClaim({ initialUsername, onClaimed });
  const message = useMessage(claim.state, claim.saveError);
  const suggestions =
    claim.state.kind === "taken" || claim.state.kind === "reserved"
      ? claim.state.suggestions.slice(0, 3)
      : [];
  const isError = message.tone === "error";

  useEffect(() => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    input.focus();
  }, []);

  return (
    <div className="animate-auth-step-in">
      <AuthLogo />
      <AuthHeading>{t("username.title")}</AuthHeading>
      <AuthSubtitle>{t("username.subtitle")}</AuthSubtitle>

      <form
        className="mt-6 space-y-4"
        noValidate
        onSubmit={async (event) => {
          event.preventDefault();
          const done = await claim.submit();
          if (!done) {
            inputRef.current?.focus();
          }
        }}
      >
        <div className="space-y-2">
          <Label className="text-sm font-medium" htmlFor="username">
            {t("username.label")}
          </Label>
          <div className="relative">
            <span
              aria-hidden="true"
              className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-base"
            >
              @
            </span>
            <Input
              aria-describedby={MESSAGE_ID}
              aria-invalid={isError || undefined}
              autoCapitalize="none"
              // A new handle, not a saved login: keep autofill and password managers out.
              autoComplete="off"
              autoCorrect="off"
              className={cn(authInputClassName, "pr-11 pl-9")}
              data-1p-ignore
              data-lpignore="true"
              enterKeyHint="done"
              id="username"
              inputMode="text"
              maxLength={USERNAME_MAX_LENGTH}
              name="username"
              onBlur={claim.blur}
              onChange={(event) => claim.change(event.target.value)}
              readOnly={claim.saving}
              ref={inputRef}
              spellCheck={false}
              value={claim.username}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
            >
              <UsernameStatusIcon kind={claim.state.kind} />
            </span>
          </div>
          <FieldMessage
            id={MESSAGE_ID}
            key={`${message.tone}:${message.text}`}
            tone={
              message.tone === "hint" && claim.state.kind === "checking"
                ? "hint"
                : message.tone
            }
          >
            {message.text}
          </FieldMessage>
        </div>

        {suggestions.length > 0 ? (
          <div className="space-y-2">
            <p className="text-muted-foreground text-sm" id={SUGGESTIONS_ID}>
              {t("username.suggestions")}
            </p>
            <fieldset
              aria-labelledby={SUGGESTIONS_ID}
              className="flex min-w-0 flex-wrap gap-2"
            >
              {suggestions.map((suggestion) => (
                <Button
                  className="relative h-9 rounded-full after:absolute after:-inset-1"
                  key={suggestion}
                  onClick={() => {
                    claim.pickSuggestion(suggestion);
                    inputRef.current?.focus();
                  }}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  @{suggestion}
                </Button>
              ))}
            </fieldset>
          </div>
        ) : null}

        <Button
          aria-busy={claim.saving || undefined}
          className={authPrimaryButtonClassName}
          disabled={claim.saving}
          type="submit"
        >
          {claim.saving ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              {t("username.saving")}
            </>
          ) : (
            t("username.submit")
          )}
        </Button>
      </form>

      <div className="mt-2 text-center">
        <Button
          className="text-muted-foreground min-h-11 text-sm"
          disabled={claim.saving}
          onClick={onSignOut}
          type="button"
          variant="link"
        >
          {t("username.signOut")}
        </Button>
      </div>
    </div>
  );
}
