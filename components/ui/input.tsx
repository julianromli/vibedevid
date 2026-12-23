import type * as React from "react";

import { fieldClassName } from "@/components/ui/form-classes";
import { cn } from "@/lib/utils";

function Input({
  ref,
  className,
  type,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement> & {
  ref?: React.Ref<HTMLInputElement>;
}) {
  return (
    <input
      className={cn(
        fieldClassName,
        "file:text-foreground flex h-10 file:border-0 file:bg-transparent file:text-sm file:font-medium",
        className
      )}
      ref={ref}
      type={type}
      {...props}
    />
  );
}

Input.displayName = "Input";

export { Input };
