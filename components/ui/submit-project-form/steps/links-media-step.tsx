import { Image } from "@unpic/react";
import {
  ChevronLeft,
  ChevronRight,
  Globe,
  ImagePlus,
  Loader2,
  RotateCw,
  Star,
  X,
} from "lucide-react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { FieldMessage } from "@/components/auth/field-message";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { authInputClassName } from "@/components/ui/form-classes";
import { Input } from "@/components/ui/input";
import type { Option } from "@/components/ui/multiselect";
import MultipleSelector from "@/components/ui/multiselect";
import { Progress } from "@/components/ui/progress";
import type { FieldStepProps } from "@/components/ui/submit-project-form/field-parts";
import {
  errorId,
  FieldFooter,
  FieldLabel,
  fieldAria,
  hintId,
} from "@/components/ui/submit-project-form/field-parts";
import { getFaviconUrl } from "@/lib/favicon-utils";
import type { Shot } from "@/lib/project-screenshots";
import { MAX_SCREENSHOTS } from "@/lib/project-screenshots";
import { PROJECT_LIMITS } from "@/lib/project-submission";
import { normalizeProjectWebsiteUrl } from "@/lib/project-url";
import { cn } from "@/lib/utils";

const techOptions: Option[] = [
  { value: "next.js", label: "Next.js" },
  { value: "react", label: "React" },
  { value: "typescript", label: "TypeScript" },
  { value: "javascript", label: "JavaScript" },
  { value: "vue", label: "Vue.js" },
  { value: "angular", label: "Angular" },
  { value: "svelte", label: "Svelte" },
  { value: "tailwindcss", label: "Tailwind CSS" },
  { value: "css", label: "CSS" },
  { value: "scss", label: "SCSS" },
  { value: "nodejs", label: "Node.js" },
  { value: "express", label: "Express.js" },
  { value: "fastify", label: "Fastify" },
  { value: "nestjs", label: "NestJS" },
  { value: "python", label: "Python" },
  { value: "django", label: "Django" },
  { value: "flask", label: "Flask" },
  { value: "fastapi", label: "FastAPI" },
  { value: "java", label: "Java" },
  { value: "spring", label: "Spring Boot" },
  { value: "csharp", label: "C#" },
  { value: "dotnet", label: ".NET" },
  { value: "go", label: "Go" },
  { value: "rust", label: "Rust" },
  { value: "php", label: "PHP" },
  { value: "laravel", label: "Laravel" },
  { value: "mongodb", label: "MongoDB" },
  { value: "postgresql", label: "PostgreSQL" },
  { value: "mysql", label: "MySQL" },
  { value: "sqlite", label: "SQLite" },
  { value: "redis", label: "Redis" },
  { value: "supabase", label: "Supabase" },
  { value: "firebase", label: "Firebase" },
  { value: "aws", label: "AWS" },
  { value: "vercel", label: "Vercel" },
  { value: "netlify", label: "Netlify" },
  { value: "docker", label: "Docker" },
  { value: "kubernetes", label: "Kubernetes" },
  { value: "graphql", label: "GraphQL" },
  { value: "apollo", label: "Apollo" },
  { value: "trpc", label: "tRPC" },
  { value: "prisma", label: "Prisma" },
  { value: "drizzle", label: "Drizzle" },
  { value: "shadcn", label: "shadcn/ui" },
  { value: "chakra", label: "Chakra UI" },
  { value: "mantine", label: "Mantine" },
  { value: "antd", label: "Ant Design" },
  { value: "material-ui", label: "Material-UI" },
];

export const SCREENSHOTS_DROPZONE_ID = "screenshots-dropzone";
/** cmdk overrides the tag input's id, so focus finds the input through this wrapper. */
export const TAGS_FIELD_ID = "tags-field";

export interface LinksMediaStepProps extends FieldStepProps {
  faviconUrl: string;
  onAddFiles: (files: File[]) => void;
  onMakeCover: (id: string) => void;
  onMoveShot: (id: string, delta: -1 | 1) => void;
  onRemoveShot: (id: string) => void;
  onRetryShot: (id: string) => void;
  selectedTags: Option[];
  setFaviconUrl: (value: string) => void;
  setSelectedTags: (value: Option[]) => void;
  setWebsiteUrl: (value: string) => void;
  shots: Shot[];
  uploadNotice: string | null;
  /** Shown when the user pressed Next while uploads were still running. */
  uploadsBusyMessage: string | null;
  websiteUrl: string;
}

const iconButton = "size-11 rounded-lg sm:size-8";

function ShotTile({
  shot,
  index,
  count,
  disabled,
  onRetry,
  onRemove,
  onMakeCover,
  onMove,
}: {
  shot: Shot;
  index: number;
  count: number;
  disabled: boolean;
  onRetry: () => void;
  onRemove: () => void;
  onMakeCover: () => void;
  onMove: (delta: -1 | 1) => void;
}) {
  const { t } = useTranslation("projectSubmit");
  const n = index + 1;
  const isCover = index === 0;
  const isBusy = shot.status === "queued" || shot.status === "uploading";

  return (
    <li
      className="animate-auth-step-in space-y-2"
      data-testid={`screenshot-tile-${index}`}
    >
      <div
        className={cn(
          "bg-muted relative aspect-video overflow-hidden rounded-xl border",
          shot.status === "error" && "border-destructive"
        )}
      >
        {shot.previewUrl ? (
          <Image
            alt={t("form.upload.alt", { n })}
            className={cn("h-full w-full object-cover", isBusy && "opacity-60")}
            height={180}
            src={shot.url ?? shot.previewUrl}
            width={320}
          />
        ) : null}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {isCover && (
            <Badge variant="secondary">{t("form.upload.cover")}</Badge>
          )}
          {shot.source === "github" && (
            <Badge className="bg-background/90" variant="outline">
              {t("form.upload.fromGithub")}
            </Badge>
          )}
        </div>
        {isBusy ? (
          <Progress
            aria-label={t("form.upload.alt", { n })}
            className="absolute inset-x-0 bottom-0 h-1 rounded-none [&>*]:transition-transform [&>*]:duration-200 [&>*]:ease-out"
            value={shot.progress}
          />
        ) : null}
      </div>
      {isBusy ? (
        <p className="text-muted-foreground flex items-center gap-1.5 text-xs tabular-nums">
          <Loader2 aria-hidden="true" className="size-3 animate-spin" />
          {shot.status === "queued"
            ? t("form.upload.queued")
            : t("form.upload.progress", { progress: shot.progress })}
        </p>
      ) : null}
      {shot.status === "error" && shot.error && (
        <FieldMessage id={`screenshot-${shot.id}-error`} tone="error">
          {shot.error}
        </FieldMessage>
      )}
      <div className="flex flex-wrap items-center gap-1">
        {shot.status === "error" ? (
          <Button
            aria-label={t("form.upload.retryLabel", { n })}
            className="min-h-11 rounded-lg sm:min-h-8"
            disabled={disabled}
            onClick={onRetry}
            size="sm"
            type="button"
            variant="outline"
          >
            <RotateCw aria-hidden="true" className="size-4" />
            {t("form.upload.retry")}
          </Button>
        ) : (
          <>
            <Button
              aria-label={t("form.upload.makeCover", { n })}
              className={iconButton}
              disabled={disabled || isCover || isBusy}
              onClick={onMakeCover}
              size="icon"
              type="button"
              variant="ghost"
            >
              <Star aria-hidden="true" className="size-4" />
            </Button>
            <Button
              aria-label={t("form.upload.moveLeft", { n })}
              className={iconButton}
              disabled={disabled || index === 0}
              onClick={() => onMove(-1)}
              size="icon"
              type="button"
              variant="ghost"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </Button>
            <Button
              aria-label={t("form.upload.moveRight", { n })}
              className={iconButton}
              disabled={disabled || index === count - 1}
              onClick={() => onMove(1)}
              size="icon"
              type="button"
              variant="ghost"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </Button>
          </>
        )}
        <Button
          aria-label={t("form.upload.remove", { n })}
          className={cn(iconButton, "ml-auto")}
          data-remove-shot={index}
          disabled={disabled}
          onClick={onRemove}
          size="icon"
          type="button"
          variant="ghost"
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </li>
  );
}

/** The normalized website URL (when it differs from what was typed) and the favicon to preview. */
function deriveUrlPreviews(websiteUrl: string, faviconUrl: string) {
  const trimmedWebsiteUrl = websiteUrl.trim();
  const normalizedWebsiteUrl = normalizeProjectWebsiteUrl(websiteUrl);
  const savedAs =
    normalizedWebsiteUrl && normalizedWebsiteUrl !== trimmedWebsiteUrl
      ? normalizedWebsiteUrl
      : null;
  const faviconPreview =
    faviconUrl.trim() ||
    (normalizedWebsiteUrl ? getFaviconUrl(normalizedWebsiteUrl) : "");
  return { savedAs, faviconPreview };
}

function FaviconPreviewIcon({
  src,
  isBroken,
  onError,
}: {
  src: string;
  isBroken: boolean;
  onError: () => void;
}) {
  if (isBroken) {
    return (
      <Globe
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
      />
    );
  }
  return (
    <Image
      alt=""
      className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2"
      height={16}
      onError={onError}
      src={src}
      width={16}
    />
  );
}

export function LinksMediaStep({
  websiteUrl,
  setWebsiteUrl,
  faviconUrl,
  setFaviconUrl,
  selectedTags,
  setSelectedTags,
  shots,
  uploadNotice,
  uploadsBusyMessage,
  onAddFiles,
  onRetryShot,
  onRemoveShot,
  onMakeCover,
  onMoveShot,
  errors,
  onFieldBlur,
  disabled,
}: LinksMediaStepProps) {
  const { t } = useTranslation("projectSubmit");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [brokenFavicon, setBrokenFavicon] = useState<string | null>(null);
  // Counted, so dragging over a child does not flicker the state.
  const dragDepth = useRef(0);

  const { savedAs, faviconPreview } = deriveUrlPreviews(websiteUrl, faviconUrl);
  const isFull = shots.length >= MAX_SCREENSHOTS;

  const pickFiles = (files: FileList | null) => {
    if (!files || files.length === 0) {
      return;
    }
    onAddFiles(Array.from(files));
  };

  const removeAndRefocus = (id: string, index: number) => {
    onRemoveShot(id);
    // Keep focus in the list: the next tile's remove button, or the dropzone.
    setTimeout(() => {
      const buttons =
        listRef.current?.querySelectorAll<HTMLButtonElement>(
          "[data-remove-shot]"
        );
      const target = buttons?.[Math.min(index, (buttons?.length ?? 1) - 1)];
      (
        target ??
        document.querySelector<HTMLElement>(`#${SCREENSHOTS_DROPZONE_ID}`)
      )?.focus();
    }, 0);
  };

  return (
    <div className="space-y-6">
      <div>
        <FieldLabel htmlFor="website_url" optional>
          {t("form.websiteUrl")}
        </FieldLabel>
        <Input
          autoCapitalize="none"
          autoComplete="url"
          autoCorrect="off"
          className={cn(authInputClassName, "mt-2")}
          disabled={disabled}
          enterKeyHint="next"
          id="website_url"
          inputMode="url"
          name="website_url"
          onBlur={() => onFieldBlur("website_url")}
          onChange={(e) => setWebsiteUrl(e.target.value)}
          placeholder={t("form.websitePlaceholder")}
          spellCheck={false}
          type="url"
          value={websiteUrl}
          {...fieldAria("website_url", errors)}
        />
        <FieldFooter
          error={errors.website_url}
          field="website_url"
          hint={
            savedAs
              ? t("form.websiteSavedAs", { url: savedAs })
              : t("form.websiteHint")
          }
        />
      </div>

      <div>
        <FieldLabel htmlFor="favicon_url" optional>
          {t("form.faviconUrl")}
        </FieldLabel>
        <div className="relative mt-2">
          {faviconPreview ? (
            <FaviconPreviewIcon
              isBroken={faviconPreview === brokenFavicon}
              onError={() => setBrokenFavicon(faviconPreview)}
              src={faviconPreview}
            />
          ) : null}
          <Input
            autoCapitalize="none"
            autoCorrect="off"
            className={cn(authInputClassName, faviconPreview && "pl-10")}
            disabled={disabled}
            enterKeyHint="done"
            id="favicon_url"
            inputMode="url"
            name="favicon_url"
            onBlur={() => onFieldBlur("favicon_url")}
            onChange={(e) => setFaviconUrl(e.target.value)}
            placeholder={t("form.faviconPlaceholder")}
            spellCheck={false}
            type="url"
            value={faviconUrl}
            {...fieldAria("favicon_url", errors)}
          />
        </div>
        <FieldFooter
          error={errors.favicon_url}
          field="favicon_url"
          hint={t("form.faviconHint")}
        />
      </div>

      {/* biome-ignore lint/a11y/noStaticElementInteractions: only stops Enter in the tag input from submitting the form. */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: same wrapper; it only cancels the form submit that Enter would trigger inside the tag input. */}
      <div
        onKeyDown={(e) => {
          // Enter adds a tag here. It must not also submit the form.
          if (e.key === "Enter") {
            e.preventDefault();
          }
        }}
      >
        {/* cmdk sets its own input id and hidden label (commandProps.label), so this label is visual only. */}
        <FieldLabel>{t("form.techStack")}</FieldLabel>
        <div className="mt-2" id={TAGS_FIELD_ID}>
          <MultipleSelector
            className={cn(
              "bg-muted/30 min-h-12 rounded-xl text-base",
              errors.tags && "border-destructive"
            )}
            commandProps={{ label: t("form.techStack") }}
            creatable
            defaultOptions={techOptions}
            disabled={disabled}
            emptyIndicator={
              <p className="text-muted-foreground text-center text-sm">
                {t("form.techStackEmpty")}
              </p>
            }
            inputProps={{
              onBlur: () => onFieldBlur("tags"),
              enterKeyHint: "enter",
              ...fieldAria("tags", errors),
            }}
            maxSelected={PROJECT_LIMITS.MAX_TAG_COUNT}
            onChange={setSelectedTags}
            placeholder={t("form.techStackPlaceholder")}
            value={selectedTags}
          />
        </div>
        <FieldFooter
          error={errors.tags}
          field="tags"
          hint={t("form.tagsHint")}
        />
      </div>

      <fieldset aria-describedby={hintId("image_urls")}>
        <legend className="text-sm font-medium">
          {t("form.screenshotCount", {
            count: shots.length,
            max: MAX_SCREENSHOTS,
          })}
        </legend>
        <p
          className="text-muted-foreground mt-1 text-sm"
          id={hintId("image_urls")}
        >
          {t("form.screenshotHint")}
        </p>

        {shots.length > 0 && (
          <ul
            className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3"
            ref={listRef}
          >
            {shots.map((shot, index) => (
              <ShotTile
                count={shots.length}
                disabled={disabled}
                index={index}
                key={shot.id}
                onMakeCover={() => onMakeCover(shot.id)}
                onMove={(delta) => onMoveShot(shot.id, delta)}
                onRemove={() => removeAndRefocus(shot.id, index)}
                onRetry={() => onRetryShot(shot.id)}
                shot={shot}
              />
            ))}
          </ul>
        )}

        {isFull ? (
          <p className="text-muted-foreground mt-3 text-sm">
            {t("form.upload.full")}
          </p>
        ) : (
          <>
            <button
              aria-describedby={
                errors.image_urls
                  ? `${hintId("image_urls")} ${errorId("image_urls")}`
                  : undefined
              }
              aria-invalid={errors.image_urls ? true : undefined}
              className={cn(
                "hover:bg-muted/50 focus-visible:ring-primary focus-visible:ring-offset-background mt-3 flex w-full flex-col items-center gap-2 rounded-xl border border-dashed px-6 py-10 text-center transition-colors duration-150 ease-out focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50",
                isDragging
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30",
                errors.image_urls && "border-destructive"
              )}
              disabled={disabled}
              id={SCREENSHOTS_DROPZONE_ID}
              onClick={() => fileInputRef.current?.click()}
              onDragEnter={(e) => {
                e.preventDefault();
                dragDepth.current += 1;
                setIsDragging(true);
              }}
              onDragLeave={() => {
                dragDepth.current = Math.max(0, dragDepth.current - 1);
                if (dragDepth.current === 0) {
                  setIsDragging(false);
                }
              }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                dragDepth.current = 0;
                setIsDragging(false);
                if (!disabled) {
                  pickFiles(e.dataTransfer.files);
                }
              }}
              type="button"
            >
              <ImagePlus
                aria-hidden="true"
                className="text-muted-foreground size-5"
              />
              <span className="text-sm font-medium">
                {isDragging
                  ? t("form.upload.dropActive")
                  : t("form.upload.dropzone")}
              </span>
              <span className="text-muted-foreground text-xs">
                {t("form.upload.dropzoneHint")}
              </span>
            </button>
            <input
              accept="image/jpeg,image/png,image/webp"
              aria-hidden="true"
              className="sr-only"
              data-testid="screenshot-file-input"
              multiple
              onChange={(e) => {
                pickFiles(e.target.files);
                e.target.value = "";
              }}
              ref={fileInputRef}
              tabIndex={-1}
              type="file"
            />
          </>
        )}

        {uploadNotice ? (
          <FieldMessage id="screenshots-notice" tone="info">
            {uploadNotice}
          </FieldMessage>
        ) : null}
        {uploadsBusyMessage ? (
          <FieldMessage id="screenshots-busy" tone="error">
            {uploadsBusyMessage}
          </FieldMessage>
        ) : null}
        <FieldFooter error={errors.image_urls} field="image_urls" />
      </fieldset>
    </div>
  );
}
