import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useLocale } from "@/hooks/use-locale";
import type { Locale } from "@/i18n";
import { routing } from "@/i18n";
import {
  LEGACY_LOCALE_COOKIE_NAME,
  LOCALE_COOKIE_MAX_AGE,
  LOCALE_COOKIE_NAME,
} from "@/lib/locale";

const localeLabels: Record<Locale, { label: string; flag: string }> = {
  id: { label: "Bahasa Indonesia", flag: "🇮🇩" },
  en: { label: "English", flag: "🇬🇧" },
};

export function LanguageSwitcher() {
  // SSR and the client agree on the locale (the SSR HTML carries it, see
  // lib/locale.ts), so the menu renders the same on both without a guard.
  const locale = useLocale();
  const { t } = useTranslation();

  const handleLocaleChange = (newLocale: Locale) => {
    if (newLocale === locale) {
      return;
    }

    // The locale lives in a cookie (URLs carry no locale prefix: `/en/...`
    // redirects to the bare path). Set it and reload so SSR renders the new
    // language.
    // biome-ignore lint/suspicious/noDocumentCookie: plain locale preference cookie, read server-side on the next request
    document.cookie = `${LOCALE_COOKIE_NAME}=${newLocale}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    // Drop the pre-rename cookie so it can't shadow the new choice.
    // biome-ignore lint/suspicious/noDocumentCookie: expiring the legacy locale cookie
    document.cookie = `${LEGACY_LOCALE_COOKIE_NAME}=; path=/; max-age=0; samesite=lax`;
    window.location.reload();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-9 w-9" size="icon" variant="ghost">
          <Globe className="h-4 w-4" />
          <span className="sr-only">{t("settings.switchLanguage")}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {routing.locales.map((loc) => (
          <DropdownMenuItem
            className={loc === locale ? "bg-accent" : ""}
            key={loc}
            onClick={() => handleLocaleChange(loc)}
          >
            <span className="mr-2">{localeLabels[loc].flag}</span>
            {localeLabels[loc].label}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
