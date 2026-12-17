import { Check, CircleAlert, Loader2 } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type FieldMessageTone =
  "error" | "success" | "hint" | "info" | "loading";

/** One line under a field. Errors are `role="alert"`; the rest are polite. */
export function FieldMessage({
  id,
  tone,
  children,
}: {
  id: string;
  tone: FieldMessageTone;
  children: ReactNode;
}) {
  const isError = tone === "error";
  return (
    <p
      aria-live={isError ? undefined : "polite"}
      className={cn(
        "animate-auth-message-in mt-2 flex gap-2 text-sm leading-5",
        isError && "text-destructive",
        (tone === "success" || tone === "info") && "text-foreground",
        (tone === "hint" || tone === "loading") && "text-muted-foreground"
      )}
      id={id}
      role={isError ? "alert" : undefined}
    >
      {isError ? (
        <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      ) : null}
      {tone === "success" ? (
        <Check
          aria-hidden="true"
          className="text-foreground dark:text-primary mt-0.5 size-4 shrink-0"
        />
      ) : null}
      {tone === "loading" ? (
        <Loader2
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 animate-spin"
        />
      ) : null}
      <span>{children}</span>
    </p>
  );
}
