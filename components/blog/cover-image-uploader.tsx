import {
  Image as ImageIcon,
  Link as LinkIcon,
  Loader2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUploadThing } from "@/lib/uploadthing-client";
import { cn } from "@/lib/utils";

interface CoverImageUploaderProps {
  disabled?: boolean;
  isUploading: boolean;
  onChange: (value: string) => void;
  onUploadComplete: (url: string) => void;
  onUploadError: (error: Error) => void;
  onUploadStart: () => void;
  value: string;
}

/** Returns the normalized URL when `rawUrl` is an absolute http(s) URL. */
export function parseHttpOrHttpsUrl(rawUrl: string): string | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

const INVALID_URL_MESSAGE = "Enter a valid http:// or https:// image URL";

/**
 * Keeps a local draft so typing doesn't swap the form to the preview after the
 * first keystroke. The URL is committed on blur, Enter, or a paste of a
 * complete http(s) URL.
 */
function UrlInputSection({
  onChange,
  disabled,
  isUploading,
}: {
  onChange: (value: string) => void;
  disabled: boolean;
  isUploading: boolean;
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);

  const commit = (raw: string) => {
    if (raw.trim() === "") {
      setError(null);
      return;
    }
    const url = parseHttpOrHttpsUrl(raw);
    if (!url) {
      setError(INVALID_URL_MESSAGE);
      return;
    }
    setError(null);
    onChange(url);
  };

  return (
    <div className="space-y-2">
      <Label
        className="flex items-center gap-2 text-sm font-medium"
        htmlFor="cover-url"
      >
        <LinkIcon className="h-4 w-4" />
        <span>Or paste image URL</span>
      </Label>
      <div className="relative">
        <Input
          aria-describedby={error ? "cover-url-error" : "cover-url-hint"}
          aria-invalid={error ? true : undefined}
          className={cn(
            "pr-10",
            draft &&
              !error &&
              "ring-primary/20 ring-offset-background ring-2 ring-offset-2"
          )}
          disabled={disabled || isUploading}
          id="cover-url"
          inputMode="url"
          onBlur={() => commit(draft)}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) {
              setError(null);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Don't submit the surrounding blog form.
              e.preventDefault();
              commit(draft);
            }
          }}
          onPaste={(e) => {
            const pasted = e.clipboardData.getData("text");
            if (parseHttpOrHttpsUrl(pasted)) {
              e.preventDefault();
              setDraft(pasted.trim());
              commit(pasted);
            }
          }}
          placeholder="https://example.com/image.jpg"
          spellCheck={false}
          type="url"
          value={draft}
        />
        {draft ? (
          <Button
            aria-label="Clear image URL"
            className="hover:bg-muted absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 rounded-full before:hidden"
            disabled={disabled || isUploading}
            onClick={() => {
              setDraft("");
              setError(null);
            }}
            // Keep focus in the input so its blur doesn't commit the draft
            // the user is clearing.
            onMouseDown={(e) => e.preventDefault()}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
      {error ? (
        <p
          className="text-destructive text-xs"
          id="cover-url-error"
          role="alert"
        >
          {error}
        </p>
      ) : (
        <p className="text-muted-foreground text-xs" id="cover-url-hint">
          Paste a direct image link, then press Enter
        </p>
      )}
    </div>
  );
}

function UploadZone({
  isUploading,
  onFileSelect,
}: {
  isUploading: boolean;
  onFileSelect: (file: File) => void;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-300",
        "border-border hover:border-primary/50 hover:bg-muted/30",
        isUploading && "pointer-events-none opacity-50"
      )}
    >
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-[0.03]" />

      <div className="flex flex-col items-center justify-center gap-4 p-8 text-center">
        <div
          className={cn(
            "relative flex h-14 w-14 items-center justify-center rounded-full transition-all duration-300",
            "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          )}
        >
          {isUploading ? (
            <Loader2 className="h-6 w-6 animate-spin" />
          ) : (
            <Upload className="h-6 w-6" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-lg font-medium">Drag & drop an image</p>
          <p className="text-muted-foreground text-sm">
            or click to browse from your device
          </p>
        </div>

        <div className="text-muted-foreground/70 flex items-center gap-2 text-xs">
          <span className="bg-muted rounded-full px-2 py-1">PNG</span>
          <span className="bg-muted rounded-full px-2 py-1">JPG</span>
          <span className="bg-muted rounded-full px-2 py-1">WEBP</span>
          <span className="text-muted-foreground/50">•</span>
          <span>Max 4MB</span>
        </div>

        <input
          accept="image/jpeg,image/png,image/webp"
          aria-label="Upload cover image"
          className="absolute inset-0 cursor-pointer opacity-0"
          disabled={isUploading}
          id="blog-cover-image"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              onFileSelect(file);
            }
          }}
          type="file"
        />
      </div>
    </div>
  );
}

function ImagePreview({
  src,
  onClear,
  isUploading,
}: {
  src: string;
  onClear: () => void;
  isUploading: boolean;
}) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [error, setError] = useState(false);

  return (
    <div className="group bg-muted/30 relative overflow-hidden rounded-xl border transition-all duration-300 hover:shadow-lg">
      <div className="aspect-[21/9] w-full overflow-hidden">
        <div
          className={cn(
            "h-full w-full transition-opacity duration-300",
            isLoaded && !error ? "opacity-100" : "opacity-0"
          )}
        >
          {error ? (
            <div className="bg-muted flex h-full w-full items-center justify-center">
              <div className="text-center">
                <ImageIcon className="text-muted-foreground/50 mx-auto h-12 w-12" />
                <p className="text-muted-foreground mt-2 text-sm">
                  Failed to load image
                </p>
              </div>
            </div>
          ) : (
            // biome-ignore lint/a11y/noNoninteractiveElementInteractions: onLoad/onError are image load events, not user interactions
            <img
              alt="Cover preview"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              height={900}
              loading="lazy"
              onError={() => setError(true)}
              onLoad={() => setIsLoaded(true)}
              src={src}
              width={2100}
            />
          )}
        </div>
      </div>

      <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-300 group-hover:bg-black/40">
        <Button
          className="gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          disabled={isUploading}
          onClick={onClear}
          size="sm"
          type="button"
          variant="destructive"
        >
          <X className="h-4 w-4" />
          Remove Image
        </Button>
      </div>

      <div className="absolute right-3 bottom-3 rounded-full bg-black/70 px-3 py-1 opacity-0 backdrop-blur-sm transition-opacity duration-300 group-hover:opacity-100">
        <span className="text-xs font-medium text-white">Cover Image</span>
      </div>
    </div>
  );
}

export function CoverImageUploader({
  value,
  onChange,
  isUploading,
  onUploadStart,
  onUploadComplete,
  onUploadError,
  disabled = false,
}: CoverImageUploaderProps) {
  const { startUpload } = useUploadThing("blogImageUploader", {
    onUploadBegin: () => {
      onUploadStart();
    },
    onClientUploadComplete: (res) => {
      const url = res?.[0]?.ufsUrl || res?.[0]?.url;
      if (url) {
        onUploadComplete(url);
      } else {
        onUploadError(new Error("No URL returned from upload"));
      }
    },
    onUploadError: (error) => {
      onUploadError(error);
    },
  });

  const handleFileSelect = useCallback(
    async (file: File) => {
      try {
        await startUpload([file]);
      } catch (err) {
        onUploadError(err instanceof Error ? err : new Error("Upload failed"));
      }
    },
    [startUpload, onUploadError]
  );

  const hasImage = value.trim() !== "";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label
          className="flex items-center gap-2"
          htmlFor={hasImage ? undefined : "blog-cover-image"}
        >
          <span>Cover Image</span>
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        {hasImage && !isUploading ? (
          <Button
            className="text-muted-foreground hover:text-foreground"
            onClick={() => onChange("")}
            size="sm"
            type="button"
            variant="ghost"
          >
            Clear
          </Button>
        ) : null}
      </div>

      {hasImage ? (
        <ImagePreview
          isUploading={isUploading}
          key={value}
          onClear={() => onChange("")}
          src={value}
        />
      ) : (
        <div className="space-y-4">
          <UploadZone
            isUploading={isUploading}
            onFileSelect={handleFileSelect}
          />

          <UrlInputSection
            disabled={disabled}
            isUploading={isUploading}
            onChange={onChange}
          />

          <p className="text-muted-foreground/70 text-xs">
            Paste an image URL or upload a file (max 4MB).
          </p>
        </div>
      )}
    </div>
  );
}
