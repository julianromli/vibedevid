"use client";

import { useRouter } from "@/lib/navigation";
import type { ButtonProps } from "./ui/button";
import { Button } from "./ui/button";

export function BackButton({
  variant = "outline",
  children = "Go Back",
  ...props
}: ButtonProps) {
  const router = useRouter();
  return (
    <Button onClick={() => router.back()} variant={variant} {...props}>
      {children}
    </Button>
  );
}
