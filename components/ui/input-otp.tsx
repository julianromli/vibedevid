"use client";

import { OTPInput, OTPInputContext } from "input-otp";
import * as React from "react";
import { cn } from "@/lib/utils";

function InputOTP({
  className,
  containerClassName,
  ...props
}: React.ComponentProps<typeof OTPInput> & { containerClassName?: string }) {
  return (
    <OTPInput
      className={cn("disabled:cursor-not-allowed", className)}
      containerClassName={cn(
        "flex items-center gap-2 has-disabled:opacity-50",
        containerClassName
      )}
      data-slot="input-otp"
      {...props}
    />
  );
}

function InputOTPGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      className={cn("flex items-center", className)}
      data-slot="input-otp-group"
      {...props}
    />
  );
}

function InputOTPSlot({
  index,
  className,
  invalid,
  ...props
}: React.ComponentProps<"div"> & { index: number; invalid?: boolean }) {
  const inputOTPContext = React.useContext(OTPInputContext);
  const { char, hasFakeCaret, isActive } = inputOTPContext?.slots[index] ?? {};

  return (
    <div
      className={cn(
        "border-border bg-muted/30 relative flex h-14 w-12 items-center justify-center border-y border-r text-2xl font-medium tabular-nums transition-[box-shadow,border-color] first:rounded-l-xl first:border-l last:rounded-r-xl max-[400px]:h-13 max-[400px]:w-11",
        "data-[active=true]:ring-primary data-[active=true]:z-10 data-[active=true]:ring-2",
        "data-[invalid=true]:border-destructive data-[invalid=true]:data-[active=true]:ring-destructive",
        className
      )}
      data-active={isActive}
      data-invalid={invalid || undefined}
      data-slot="input-otp-slot"
      {...props}
    >
      {char}
      {hasFakeCaret ? (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="bg-foreground motion-safe:animate-caret-blink h-6 w-px" />
        </div>
      ) : null}
    </div>
  );
}

function InputOTPSeparator(props: React.ComponentProps<"div">) {
  return (
    <div aria-hidden="true" data-slot="input-otp-separator" {...props}>
      <div className="bg-muted-foreground/50 h-0.5 w-2 rounded-full" />
    </div>
  );
}

export { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot };
