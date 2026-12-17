"use client";

import { Image } from "@unpic/react";
import { UploadButton } from "@uploadthing/react";
import { CheckCircle, Loader2, Upload, X } from "lucide-react";
import { useState } from "react";
import { AspectRatio } from "@/components/ui/aspect-ratio";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { OurFileRouter } from "@/lib/uploadthing-router";

interface CoverImageUploaderProps {
  disabled?: boolean;
  onChange: (url: string) => void;
  onError: (error: string) => void;
  value: string;
}

type ImageInputMode = "upload" | "url";

function isParsableUrl(candidate: string): boolean {
  try {
    return new URL(candidate) instanceof URL;
  } catch {
    return false;
  }
}

export function CoverImageUploader({
  value,
  onChange,
  onError,
  disabled = false,
}: CoverImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadTimeout, setUploadTimeout] = useState<NodeJS.Timeout | null>(
    null
  );
  const [imageUrl, setImageUrl] = useState("");
  const [mode, setMode] = useState<ImageInputMode>("upload");

  const handleUrlSubmit = () => {
    if (!imageUrl.trim()) {
      onError("URL gambar tidak boleh kosong");
      return;
    }

    // Basic URL validation
    if (isParsableUrl(imageUrl)) {
      onChange(imageUrl);
      onError(""); // Clear error
    } else {
      onError("URL gambar tidak valid");
    }
  };

  const handleRemoveImage = () => {
    onChange("");
    setImageUrl("");
    onError("");
  };

  return (
    <div className="space-y-4">
      {/* biome-ignore lint/a11y/noLabelWithoutControl: section heading for a composite upload/URL tabs control with no single input to bind */}
      <Label className="form-label-enhanced">Cover Image *</Label>

      {value ? (
        // Image preview with remove button
        <div className="space-y-4">
          <div className="relative">
            <AspectRatio ratio={16 / 9}>
              <Image
                alt="Event cover preview"
                className="h-full w-full rounded-lg object-cover shadow-md"
                height={450}
                src={value}
                width={800}
              />
            </AspectRatio>
            <Button
              className="absolute top-2 right-2"
              disabled={disabled}
              onClick={handleRemoveImage}
              size="sm"
              type="button"
              variant="destructive"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
            <CheckCircle className="h-4 w-4" />
            <span>Image uploaded successfully!</span>
          </div>
        </div>
      ) : (
        // Upload/URL input tabs
        <Tabs
          className="w-full"
          onValueChange={(v) => setMode(v as ImageInputMode)}
          value={mode}
        >
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger disabled={disabled} value="upload">
              Upload File
            </TabsTrigger>
            <TabsTrigger disabled={disabled} value="url">
              Image URL
            </TabsTrigger>
          </TabsList>

          <TabsContent className="mt-4" value="upload">
            <div className="border-field rounded-lg border-2 border-dashed p-6">
              <div className="text-center">
                {isUploading ? (
                  <Loader2 className="text-primary mx-auto h-12 w-12 animate-spin" />
                ) : (
                  <Upload className="text-muted-foreground mx-auto h-12 w-12" />
                )}
                <div className="mt-4">
                  {isUploading ? (
                    <div className="space-y-2">
                      <div className="bg-primary text-primary-foreground rounded-md px-4 py-2">
                        <Loader2 className="mr-2 inline h-4 w-4 animate-spin" />
                        Uploading...
                      </div>
                      <p className="text-muted-foreground text-sm">
                        Please wait while your image is being uploaded
                      </p>
                    </div>
                  ) : (
                    <UploadButton<OurFileRouter, "projectImageUploader">
                      appearance={{
                        button:
                          "bg-primary text-primary-foreground hover:bg-primary/90 px-4 py-2 rounded-md",
                        allowedContent: "text-sm text-muted-foreground mt-2",
                      }}
                      config={{
                        mode: "auto",
                      }}
                      content={{
                        button({ ready }) {
                          if (ready) {
                            return <div>Choose File</div>;
                          }
                          return "Getting ready...";
                        },
                        allowedContent({
                          ready,
                          fileTypes,
                          isUploading: uploadInProgress,
                        }) {
                          if (!ready) {
                            return "Checking what you allow";
                          }
                          if (uploadInProgress) {
                            return "Uploading...";
                          }
                          return `Image (${fileTypes.join(", ")})`;
                        },
                      }}
                      endpoint="projectImageUploader"
                      onClientUploadComplete={(res) => {
                        console.log(
                          "[CoverImageUploader] Client upload completed:",
                          res
                        );

                        // Clear timeout since upload completed
                        if (uploadTimeout) {
                          clearTimeout(uploadTimeout);
                          setUploadTimeout(null);
                        }

                        setIsUploading(false);
                        onError("");

                        // Check if we have a valid response
                        if (res && Array.isArray(res) && res.length > 0) {
                          const [uploadResult] = res;
                          const uploadedUrl = uploadResult.url;

                          if (uploadedUrl) {
                            console.log(
                              "[CoverImageUploader] Setting image URL:",
                              uploadedUrl
                            );
                            onChange(uploadedUrl);
                          } else {
                            onError(
                              "Upload completed but no URL received. Please try again."
                            );
                          }
                        } else {
                          onError(
                            "Upload completed but response format is invalid. Please try again."
                          );
                        }
                      }}
                      onUploadBegin={(name) => {
                        console.log(
                          "[CoverImageUploader] Upload started for file:",
                          name
                        );
                        setIsUploading(true);
                        onError("");

                        // Clear existing timeout if any
                        if (uploadTimeout) {
                          clearTimeout(uploadTimeout);
                        }

                        // Set a fallback timeout to prevent stuck state (2 minutes)
                        const timeoutId = setTimeout(() => {
                          console.log(
                            "[CoverImageUploader] Upload timeout - resetting state"
                          );
                          setIsUploading(false);
                          onError("Upload timed out. Please try again.");
                        }, 120_000);

                        setUploadTimeout(timeoutId);
                      }}
                      onUploadError={(error: Error) => {
                        // Clear timeout since upload failed
                        if (uploadTimeout) {
                          clearTimeout(uploadTimeout);
                          setUploadTimeout(null);
                        }

                        setIsUploading(false);

                        // Check for file size error
                        if (
                          error.message.includes("FileSizeMismatch") ||
                          error.message.includes("10MB")
                        ) {
                          onError("Ukuran file maksimal 10MB");
                        } else {
                          onError(`Gagal mengupload gambar: ${error.message}`);
                        }
                      }}
                    />
                  )}
                </div>
                <p className="text-muted-foreground mt-2 text-sm">
                  {isUploading
                    ? "Uploading your cover image..."
                    : "Upload a cover image for your event (max 10MB)"}
                </p>
              </div>
            </div>
          </TabsContent>

          <TabsContent className="mt-4" value="url">
            <div className="space-y-4">
              <div className="space-y-2">
                <Input
                  className="form-input-enhanced"
                  disabled={disabled}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://example.com/image.jpg"
                  type="url"
                  value={imageUrl}
                />
                <p className="form-helper-text text-xs">
                  Masukkan URL gambar cover event
                </p>
              </div>
              <Button
                disabled={disabled || !imageUrl.trim()}
                onClick={handleUrlSubmit}
                type="button"
              >
                Use This URL
              </Button>
            </div>
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}
