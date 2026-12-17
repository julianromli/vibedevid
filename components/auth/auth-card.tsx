"use client";

import { Link } from "@tanstack/react-router";
import { ArrowLeft, X } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/utils";

/** Shared shell for /user/auth and /user/onboarding. */
export function AuthCard({
  children,
  onBack,
  backLabel,
  showClose = true,
}: {
  children: ReactNode;
  onBack?: () => void;
  backLabel?: string;
  showClose?: boolean;
}) {
  const { t } = useTranslation("auth");
  return (
    <div className="bg-grid-pattern relative grid min-h-dvh place-items-center px-4 py-8">
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />
      <div className="bg-background/80 relative w-full max-w-[400px] rounded-3xl border p-6 backdrop-blur-xl sm:p-8">
        <div className="-mx-2 -mt-2 mb-4 flex items-center justify-between">
          <div>
            {onBack ? (
              <Button
                aria-label={backLabel ?? t("common.back")}
                className="size-11 rounded-full"
                onClick={onBack}
                size="icon"
                type="button"
                variant="ghost"
              >
                <ArrowLeft className="size-5" />
              </Button>
            ) : null}
          </div>
          <div className="flex items-center gap-1">
            <ThemeToggle className="size-11 rounded-full" />
            {showClose ? (
              <Button
                asChild
                className="size-11 rounded-full"
                size="icon"
                variant="ghost"
              >
                <Link aria-label={t("common.close")} to="/">
                  <X className="size-5" />
                </Link>
              </Button>
            ) : null}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AuthLogo() {
  return (
    <div aria-hidden="true" className="mb-5">
      <img
        alt=""
        className="block h-auto w-7 dark:hidden"
        height={28}
        src="/V_vibedevid_black.svg"
        width={28}
      />
      <img
        alt=""
        className="hidden h-auto w-7 dark:block"
        height={28}
        src="/V_vibedevid_white.svg"
        width={28}
      />
    </div>
  );
}

export function AuthHeading({
  id,
  children,
  focusOnMount = false,
}: {
  id?: string;
  children: ReactNode;
  focusOnMount?: boolean;
}) {
  return (
    <h1
      className="text-2xl leading-8 font-semibold tracking-[-0.035em] outline-none"
      id={id}
      ref={(node) => {
        if (node && focusOnMount) {
          node.focus();
        }
      }}
      tabIndex={-1}
    >
      {children}
    </h1>
  );
}

export function AuthSubtitle({ children }: { children: ReactNode }) {
  return (
    <p className="text-muted-foreground mt-2 text-sm leading-[22px]">
      {children}
    </p>
  );
}

export {
  authInputClassName,
  authPrimaryButtonClassName,
} from "@/components/ui/form-classes";

/** Primary button while a countdown runs: focusable, `aria-disabled`, visibly waiting. */
export const authWaitingButtonClassName =
  "bg-muted text-muted-foreground tabular-nums hover:bg-muted active:scale-100";

export function stepClassName(className?: string) {
  return cn("animate-auth-step-in", className);
}
