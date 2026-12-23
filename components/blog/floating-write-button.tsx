import { Link } from "@tanstack/react-router";
import { PenLine } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";

interface FloatingWriteButtonProps {
  /** Whether the user is logged in */
  isLoggedIn: boolean;
}

/**
 * Floating Action Button (FAB) that opens the blog editor.
 * Only visible for logged-in users.
 * Positioned at bottom-right of the screen.
 */
export function FloatingWriteButton({ isLoggedIn }: FloatingWriteButtonProps) {
  const { t } = useTranslation("common");

  if (!isLoggedIn) {
    return null;
  }

  return (
    <div className="animate-in fade-in zoom-in-95 animation-delay-300 fill-mode-backwards fixed right-6 bottom-6 z-50 transition-transform duration-200 ease-out hover:scale-105 active:scale-95 motion-reduce:transform-none motion-reduce:animate-none md:right-8 md:bottom-8">
      <Button
        asChild
        className="h-14 w-14 rounded-full shadow-lg transition-shadow hover:shadow-xl"
        size="lg"
      >
        <Link
          aria-label={t("writePost")}
          title={t("writePost")}
          to="/blog/editor"
        >
          <PenLine aria-hidden="true" className="h-6 w-6" />
        </Link>
      </Button>
    </div>
  );
}
