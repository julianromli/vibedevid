import { Eye } from "lucide-react";
import { useTranslation } from "react-i18next";

export function ViewCountDisplay({ views }: { views: number }) {
  const { t, i18n } = useTranslation("common");
  const count = Number.isFinite(views) ? views : 0;

  return (
    <span className="text-muted-foreground flex items-center gap-1 text-sm font-medium tabular-nums">
      <Eye aria-hidden="true" className="h-4 w-4" />
      <span aria-hidden="true">
        {count.toLocaleString(i18n.resolvedLanguage ?? i18n.language)}
      </span>
      <span className="sr-only">{t("viewCount", { count })}</span>
    </span>
  );
}
