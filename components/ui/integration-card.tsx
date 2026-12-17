/**
 * Integration Card Component
 * Displays AI tool/integration cards with icon, title, description, and link
 */

import { Link } from "@tanstack/react-router";
import { ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface IntegrationCardProps {
  buttonLabel: string;
  children: React.ReactNode;
  description: string;
  link?: string;
  title: string;
}

export function IntegrationCard({
  title,
  description,
  buttonLabel,
  children,
  link = "#",
}: IntegrationCardProps) {
  return (
    <Card className="p-6">
      <div className="relative">
        <div className="*:size-10">{children}</div>

        <div className="space-y-2 py-6">
          <h3 className="text-base font-medium">{title}</h3>
          <p className="text-muted-foreground line-clamp-2 text-sm">
            {description}
          </p>
        </div>

        <div className="flex gap-3 border-t border-dashed pt-6">
          <Button
            asChild
            className="gap-1 pr-2 shadow-none"
            size="sm"
            variant="secondary"
          >
            <Link rel="noopener noreferrer" target="_blank" to={link}>
              {buttonLabel}
              <ExternalLink className="ml-0 !size-3.5 opacity-50" />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
}
