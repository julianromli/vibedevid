import { Link } from "@tanstack/react-router";
import { useTranslation } from "react-i18next";
import { ScrollReveal } from "@/components/ui/motion-wrapper";

export function Footer() {
  const { t } = useTranslation("footer");

  return (
    <footer className="bg-muted/50 border-border relative border-t py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal
          className="flex flex-col items-center justify-between md:flex-row"
          margin="0px"
        >
          <div className="text-muted-foreground mb-4 text-sm md:mb-0">
            {t("copyright", { year: new Date().getFullYear() })}
          </div>
          <div className="flex space-x-6 text-sm">
            <Link
              className="text-muted-foreground hover:text-foreground relative pointer-coarse:before:absolute pointer-coarse:before:-inset-x-2 pointer-coarse:before:-inset-y-3"
              to="/privacy-policy"
            >
              {t("privacy")}
            </Link>
            <Link
              className="text-muted-foreground hover:text-foreground relative pointer-coarse:before:absolute pointer-coarse:before:-inset-x-2 pointer-coarse:before:-inset-y-3"
              to="/terms-of-service"
            >
              {t("terms")}
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}
