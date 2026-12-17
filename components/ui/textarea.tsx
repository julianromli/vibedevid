import type * as React from "react";

import { fieldClassName } from "@/components/ui/form-classes";
import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      className={cn(
        fieldClassName,
        "flex field-sizing-content min-h-16",
        className
      )}
      data-slot="textarea"
      {...props}
    />
  );
}

export { Textarea };
