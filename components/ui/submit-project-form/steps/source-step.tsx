import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { authInputClassName } from "@/components/ui/form-classes";
import { Input } from "@/components/ui/input";
import {
  FieldFooter,
  FieldLabel,
  hintId,
} from "@/components/ui/submit-project-form/field-parts";
import { cn } from "@/lib/utils";

export interface SourceStepProps {
  disabled: boolean;
  githubRepoUrl: string;
  importError: string | null;
  isImporting: boolean;
  onImport: () => void;
  onSkip: () => void;
  setGithubRepoUrl: (value: string) => void;
}

export function SourceStep({
  githubRepoUrl,
  setGithubRepoUrl,
  disabled,
  isImporting,
  importError,
  onImport,
  onSkip,
}: SourceStepProps) {
  const { t } = useTranslation("projectSubmit");

  return (
    <div className="space-y-4" data-testid="github-import">
      <div>
        <FieldLabel htmlFor="github_repo">{t("form.importGithub")}</FieldLabel>
        <div className="mt-2 flex flex-col gap-2 sm:flex-row">
          <Input
            aria-describedby={
              importError
                ? `${hintId("github_repo")} github_repo-error`
                : hintId("github_repo")
            }
            aria-invalid={importError ? true : undefined}
            autoCapitalize="none"
            autoCorrect="off"
            className={cn(authInputClassName, "flex-1")}
            disabled={disabled || isImporting}
            enterKeyHint="go"
            id="github_repo"
            inputMode="url"
            onChange={(e) => setGithubRepoUrl(e.target.value)}
            onKeyDown={(e) => {
              // Enter here imports instead of moving to the next step.
              if (e.key === "Enter") {
                e.preventDefault();
                if (!(disabled || isImporting)) {
                  onImport();
                }
              }
            }}
            placeholder={t("form.importGithubPlaceholder")}
            spellCheck={false}
            value={githubRepoUrl}
          />
          <Button
            aria-busy={isImporting || undefined}
            className="h-12 rounded-xl px-5 text-base sm:min-w-28"
            disabled={disabled || isImporting}
            onClick={onImport}
            type="button"
            variant="secondary"
          >
            <span className="grid place-items-center [&>*]:col-start-1 [&>*]:row-start-1">
              <span className={cn(isImporting && "invisible")}>
                {t("form.import")}
              </span>
              {isImporting ? (
                <span className="flex items-center gap-2">
                  <Loader2 aria-hidden="true" className="size-4 animate-spin" />
                  <span className="sr-only">{t("form.importing")}</span>
                </span>
              ) : null}
            </span>
          </Button>
        </div>
        <FieldFooter
          error={importError ?? undefined}
          field="github_repo"
          hint={t("form.importGithubHelper")}
        />
      </div>
      <button
        className="text-primary focus-visible:ring-ring min-h-11 text-sm font-medium underline-offset-4 hover:underline focus-visible:ring-2 focus-visible:outline-none disabled:opacity-50"
        disabled={disabled || isImporting}
        onClick={onSkip}
        type="button"
      >
        {t("form.skipImport")}
      </button>
    </div>
  );
}
