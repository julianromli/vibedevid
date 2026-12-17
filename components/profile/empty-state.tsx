"use client";

import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyStateProps {
  actionLabel?: string;
  actionLink?: string;
  description: string;
  icon: LucideIcon;
  isOwner?: boolean;
  title: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionLink,
  isOwner,
}: EmptyStateProps) {
  return (
    <div className="animate-in fade-in-50 flex flex-col items-center justify-center rounded-xl border border-dashed py-16 text-center">
      <div className="bg-muted/50 mb-4 flex h-16 w-16 items-center justify-center rounded-full">
        <Icon className="text-muted-foreground/60 h-8 w-8" />
      </div>
      <h3 className="mb-2 text-xl font-semibold">{title}</h3>
      <p className="text-muted-foreground mx-auto mb-6 max-w-sm px-4">
        {description}
      </p>

      {isOwner && actionLabel && actionLink ? (
        <Button asChild>
          <Link to={actionLink}>{actionLabel}</Link>
        </Button>
      ) : null}
    </div>
  );
}
