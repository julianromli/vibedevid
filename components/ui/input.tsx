import type * as React from "react";

import { fieldClassName } from "@/components/ui/form-classes";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

function Input({
  ref,
  className,
  type,
  ...props
}: InputProps & { ref?: React.Ref<HTMLInputElement> }) {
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

function InputWithIcon({
  ref,
  className,
  type,
  icon,
  ...props
}: InputProps & {
  ref?: React.Ref<HTMLInputElement>;
  icon: React.ReactNode;
}) {
  return (
    <div className="relative">
      {icon}
      <input
        className={cn(
          fieldClassName,
          "file:text-foreground flex h-10 file:border-0 file:bg-transparent file:text-sm file:font-medium",
          "pr-3 pl-12",
          className
        )}
        ref={ref}
        type={type}
        {...props}
      />
    </div>
  );
}

InputWithIcon.displayName = "InputWithIcon";

export { Input, InputWithIcon };
