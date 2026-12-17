"use client";

import { Loader2, Upload, X } from "lucide-react";
import { useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useUploadThing } from "@/lib/uploadthing-client";
import { cn } from "@/lib/utils";

interface EditorImageUploaderProps {
  disabled?: boolean;
  isUploading: boolean;
  onChange: (value: string) => void;
  onInsert?: () => void;
  onUploadComplete: (url: string) => void;
  onUploadError: (error: Error) => void;
  onUploadStart: () => void;
  value: string;
}

function UrlInputSection({
  value,
  onChange,
  disabled,
  isUploading,
  onInsert,
  showInsert,
}: {
  value: string;
  onChange: (value: string) => void;
  disabled: boolean;
  isUploading: boolean;
  onInsert?: () => void;
  showInsert?: boolean;
}) {
  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium" htmlFor="image-url">
        Image URL
      </Label>
      <div className="relative flex gap-2">
        <Input
          className={cn("flex-1", value && "pr-10")}
          disabled={disabled || isUploading}
          id="image-url"
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://example.com/image.jpg"
          value={value}
        />
        {value ? (
          <Button
            className="hover:bg-muted absolute top-1/2 right-1 h-7 w-7 -translate-y-1/2 rounded-full before:hidden"
            disabled={disabled || isUploading}
            onClick={() => onChange("")}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
      {showInsert && onInsert ? (
        <Button
          className="mt-2"
          disabled={!value.trim() || disabled || isUploading}
          onClick={onInsert}
          size="sm"
          type="button"
        >
          Insert
        </Button>
      ) : null}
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
        "group relative overflow-hidden rounded-lg border-2 border-dashed transition-all duration-300",
        "border-border hover:border-primary/50 hover:bg-muted/30",
        isUploading && "pointer-events-none opacity-50"
      )}
    >
      <div className="bg-grid-pattern pointer-events-none absolute inset-0 opacity-[0.03]" />

      <div className="flex flex-col items-center justify-center gap-3 p-6 text-center">
        <div
          className={cn(
            "relative flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300",
            "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary"
          )}
        >
          {isUploading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <Upload className="h-5 w-5" />
          )}
        </div>

        <div className="space-y-1">
          <p className="text-base font-medium">Drag & drop an image</p>
          <p className="text-muted-foreground text-xs">
            or click to browse from your device
          </p>
        </div>

        <div className="text-muted-foreground/70 flex items-center gap-2 text-[10px]">
          <span className="bg-muted rounded-full px-2 py-0.5">PNG</span>
          <span className="bg-muted rounded-full px-2 py-0.5">JPG</span>
          <span className="bg-muted rounded-full px-2 py-0.5">WEBP</span>
          <span className="text-muted-foreground/50">•</span>
          <span>4MB max</span>
        </div>

        <input
          accept="image/*"
          className="absolute inset-0 cursor-pointer opacity-0"
          disabled={isUploading}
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

export function EditorImageUploader({
  value,
  onChange,
  isUploading,
  onUploadStart,
  onUploadComplete,
  onUploadError,
  disabled = false,
  onInsert,
}: EditorImageUploaderProps) {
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
      {hasImage ? (
        <div className="space-y-3">
          <div className="group bg-muted/30 relative overflow-hidden rounded-lg border transition-all duration-300">
            <div className="aspect-video w-full overflow-hidden">
              <img
                alt="Preview"
                className="h-full w-full object-cover"
                height={900}
                loading="lazy"
                src={value}
                width={1600}
              />
            </div>

            <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-all duration-300 group-hover:bg-black/40">
              <Button
                className="gap-2 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                disabled={isUploading}
                onClick={() => onChange("")}
                size="sm"
                type="button"
                variant="destructive"
              >
                <X className="h-4 w-4" />
                Remove
              </Button>
            </div>
          </div>

          {onInsert ? (
            <Button
              className="w-full"
              disabled={disabled || isUploading}
              onClick={onInsert}
              type="button"
            >
              Insert Image
            </Button>
          ) : null}
        </div>
      ) : (
        <>
          <UploadZone
            isUploading={isUploading}
            onFileSelect={handleFileSelect}
          />

          <UrlInputSection
            disabled={disabled}
            isUploading={isUploading}
            onChange={onChange}
            onInsert={onInsert}
            showInsert={!!onInsert}
            value={value}
          />

          <p className="text-muted-foreground/60 text-[10px]">
            Paste a URL or upload an image (max 4MB)
          </p>
        </>
      )}
    </div>
  );
}
