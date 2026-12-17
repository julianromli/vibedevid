import { Link } from "@tanstack/react-router";
import { PenLine } from "lucide-react";
import { motion } from "motion/react";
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
    <motion.div
      animate={{ scale: 1, opacity: 1 }}
      className="fixed right-6 bottom-6 z-50 md:right-8 md:bottom-8"
      initial={{ scale: 0, opacity: 0 }}
      transition={{
        type: "spring",
        stiffness: 260,
        damping: 20,
        delay: 0.3,
      }}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
    >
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
    </motion.div>
  );
}
