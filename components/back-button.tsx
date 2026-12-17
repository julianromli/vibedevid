import { useRouter } from "@tanstack/react-router";
import type { ButtonProps } from "./ui/button";
import { Button } from "./ui/button";

export function BackButton({
  variant = "outline",
  children = "Go Back",
  ...props
}: ButtonProps) {
  const router = useRouter();
  return (
    <Button onClick={() => router.history.back()} variant={variant} {...props}>
      {children}
    </Button>
  );
}
