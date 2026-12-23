import { Slot } from "@radix-ui/react-slot";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import type * as React from "react";
import { cn } from "@/lib/utils";

function Breadcrumb({
  ref,
  ...props
}: React.ComponentPropsWithoutRef<"nav"> & { ref?: React.Ref<HTMLElement> }) {
  return <nav aria-label="breadcrumb" ref={ref} {...props} />;
}

function BreadcrumbList({
  ref,
  className,
  ...props
}: React.ComponentPropsWithoutRef<"ol"> & {
  ref?: React.Ref<HTMLOListElement>;
}) {
  return (
    <ol
      className={cn(
        "text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm break-words sm:gap-2.5",
        className
      )}
      ref={ref}
      {...props}
    />
  );
}

function BreadcrumbItem({
  ref,
  className,
  ...props
}: React.ComponentPropsWithoutRef<"li"> & { ref?: React.Ref<HTMLLIElement> }) {
  return (
    <li
      className={cn("inline-flex items-center gap-1.5", className)}
      ref={ref}
      {...props}
    />
  );
}

function BreadcrumbLink({
  ref,
  asChild,
  className,
  ...props
}: React.ComponentPropsWithoutRef<"a"> & {
  asChild?: boolean;
  ref?: React.Ref<HTMLAnchorElement>;
}) {
  const Comp = asChild ? Slot : "a";

  return (
    <Comp
      // 20px text link: on touch the ::before box grows the hit area to 44px tall.
      className={cn(
        "hover:text-foreground relative transition-colors pointer-coarse:before:absolute pointer-coarse:before:inset-x-0 pointer-coarse:before:-inset-y-3",
        className
      )}
      ref={ref}
      {...props}
    />
  );
}

function BreadcrumbPage({
  ref,
  className,
  ...props
}: React.ComponentPropsWithoutRef<"span"> & {
  ref?: React.Ref<HTMLSpanElement>;
}) {
  return (
    // biome-ignore lint/a11y/useSemanticElements: shadcn breadcrumb marks the current page as a non-navigable link-role span, not an anchor
    // biome-ignore lint/a11y/useFocusableInteractive: the current-page crumb is aria-disabled and intentionally not focusable
    <span
      aria-current="page"
      aria-disabled="true"
      className={cn("text-foreground font-normal", className)}
      ref={ref}
      role="link"
      {...props}
    />
  );
}

function BreadcrumbSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"li">) {
  return (
    <li
      aria-hidden="true"
      className={cn("[&>svg]:h-3.5 [&>svg]:w-3.5", className)}
      role="presentation"
      {...props}
    >
      {children ?? <ChevronRight />}
    </li>
  );
}

function BreadcrumbEllipsis({
  className,
  ...props
}: React.ComponentProps<"span">) {
  return (
    <span
      aria-hidden="true"
      className={cn("flex h-9 w-9 items-center justify-center", className)}
      role="presentation"
      {...props}
    >
      <MoreHorizontal className="h-4 w-4" />
      <span className="sr-only">More</span>
    </span>
  );
}

export {
  Breadcrumb,
  BreadcrumbEllipsis,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
};
