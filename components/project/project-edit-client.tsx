import { useRouter } from "@tanstack/react-router";
import { Image } from "@unpic/react";
import { UploadButton } from "@uploadthing/react";
import { Edit, Loader2, X } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Option } from "@/components/ui/multiselect";
import MultipleSelector from "@/components/ui/multiselect";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { editProjectFn } from "@/lib/actions/projects.functions";
import type { Category } from "@/lib/categories";
import { getFaviconUrl } from "@/lib/favicon-utils";
import { compressImageFiles } from "@/lib/image-compression";
import { imageKeyForUrl } from "@/lib/project-images";
import type { ProjectSubmissionInput } from "@/lib/project-submission";
import {
  buildProjectFieldErrors,
  buildProjectSubmissionSchema,
  formatProjectFieldErrors,
  PROJECT_LIMITS,
} from "@/lib/project-submission";
import type { ProjectUploadResult } from "@/lib/project-upload-result";
import {
  getConfirmedUpload,
  UNCONFIRMED_UPLOAD_MESSAGE,
} from "@/lib/project-upload-result";
import {
  isValidProjectWebsiteUrl,
  normalizeProjectWebsiteUrl,
} from "@/lib/project-url";
import { TECH_STACK_OPTIONS } from "@/lib/tech-stack";
import { uploadErrorMessage } from "@/lib/upload-error";
import type { OurFileRouter } from "@/lib/uploadthing";

const { MAX_DESCRIPTION_LENGTH, MAX_IMAGE_COUNT, MAX_TAG_COUNT } =
  PROJECT_LIMITS;

interface ProjectEditClientProps {
  categories: Category[];
  isOwner: boolean;
  project: {
    title: string;
    description: string;
    tagline: string;
    categoryRaw: string;
    url: string | null;
    imageUrls: string[];
    image: string | null;
    imageKeys: string[];
    tags: string[];
    faviconUrl: string;
  };
  projectSlug: string;
}

type EditableProject = ProjectEditClientProps["project"];

const LABEL_TEXT_CLASS =
  "flex items-center gap-2 text-sm leading-none font-medium select-none";

// The project arrives from the route loader, so every field is read defensively.
function getEditInitialState(
  project: Partial<EditableProject> | null | undefined
) {
  return {
    formData: {
      title: project?.title || "",
      description: project?.description || "",
      tagline: project?.tagline || "",
      category: project?.categoryRaw || "",
    },
    imageUrls: project?.imageUrls || (project?.image ? [project.image] : []),
    imageKeys: project?.imageKeys || [],
    tags: project?.tags
      ? project.tags.map((tag: string) => ({ value: tag, label: tag }))
      : [],
    websiteUrl: project?.url || "",
    faviconUrl: project?.faviconUrl || "",
  };
}

function getDescriptionCountClass(length: number): string {
  if (length > MAX_DESCRIPTION_LENGTH) {
    return "text-destructive";
  }
  if (length > 1500) {
    return "text-yellow-500";
  }
  return "text-muted-foreground";
}

function WebsiteUrlHint({ url }: { url: string }) {
  if (!url.trim()) {
    return "Optional. You can paste a full URL or just type google.com and we'll save it as https://google.com.";
  }
  const normalized = normalizeProjectWebsiteUrl(url);
  if (normalized && normalized !== url.trim()) {
    return `Will be saved as ${normalized}`;
  }
  if (isValidProjectWebsiteUrl(url)) {
    return "Looking good! ✨";
  }
  return (
    <span className="text-destructive">
      Enter a valid website URL or leave it empty
    </span>
  );
}

export function ProjectEditClient({
  project,
  categories,
  projectSlug,
  isOwner,
}: ProjectEditClientProps) {
  const [isEditing, setIsEditing] = useState(false);

  if (!isOwner) {
    return null;
  }

  if (!isEditing) {
    return (
      <div className="mb-4 flex justify-center md:justify-start">
        <Button onClick={() => setIsEditing(true)} size="sm" variant="outline">
          <Edit className="mr-2 h-4 w-4" />
          Edit Project
        </Button>
      </div>
    );
  }

  return (
    <ProjectEditForm
      categories={categories}
      onClose={() => setIsEditing(false)}
      project={project}
      projectSlug={projectSlug}
    />
  );
}

/** Mounted only while editing, so every open starts from the saved project. */
function ProjectEditForm({
  project,
  categories,
  projectSlug,
  onClose,
}: Omit<ProjectEditClientProps, "isOwner"> & { onClose: () => void }) {
  const router = useRouter();
  const [initial] = useState(() => getEditInitialState(project));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [editFormData, setEditFormData] = useState(initial.formData);
  const [editImageUrls, setEditImageUrls] = useState(initial.imageUrls);
  const [editImageKeys, setEditImageKeys] = useState(initial.imageKeys);
  const [selectedEditTags, setSelectedEditTags] = useState<Option[]>(
    initial.tags
  );
  const [editWebsiteUrl, setEditWebsiteUrl] = useState(initial.websiteUrl);
  const [editFaviconUrl, setEditFaviconUrl] = useState(initial.faviconUrl);

  const handleSaveEdit = async () => {
    if (!projectSlug) {
      return;
    }

    const input: ProjectSubmissionInput = {
      title: editFormData.title,
      tagline: editFormData.tagline,
      description: editFormData.description,
      category: editFormData.category,
      // Raw string: the schema normalizes valid URLs and flags invalid ones —
      // pre-normalizing here would silently turn bad URLs into null (accepted).
      websiteUrl: editWebsiteUrl,
      // Null keeps the stored favicon, or derives a new one if the website changed.
      faviconUrl: null,
      imageUrls: editImageUrls,
      imageKeys: editImageKeys,
      tags: selectedEditTags.map((tag) => tag.value),
    };
    const validation = buildProjectSubmissionSchema(undefined, {
      grandfatheredImageUrls: project.imageUrls,
    }).safeParse(input);
    if (!validation.success) {
      toast.error(
        formatProjectFieldErrors(buildProjectFieldErrors(validation.error))
      );
      return;
    }

    setIsSaving(true);

    try {
      const result = await editProjectFn({ data: { ...input, projectSlug } });

      if (result.success) {
        toast.success("Project updated successfully");
        onClose();
        void router.invalidate();
        return;
      }
      toast.error(
        result.fieldErrors
          ? formatProjectFieldErrors(result.fieldErrors)
          : result.error || "Failed to update project"
      );
    } catch {
      toast.error("Failed to update project");
    }
    setIsSaving(false);
  };

  const handleUploadComplete = (res: ProjectUploadResult[] | undefined) => {
    setIsUploading(false);

    if (!res || res.length === 0) {
      toast.error("Upload completed but no files were received.");
      return;
    }

    const confirmed = res
      .map(getConfirmedUpload)
      .filter((upload) => upload !== null);
    const newUrls = confirmed.map((upload) => upload.url);
    const newKeys = confirmed.map((upload) => upload.key);

    if (confirmed.length < res.length) {
      toast.error(UNCONFIRMED_UPLOAD_MESSAGE);
    }

    if (newUrls.length > 0) {
      setEditImageUrls((prev) => [...prev, ...newUrls]);
      setEditImageKeys((prev) => [...prev, ...newKeys]);
      toast.success(
        `Added ${newUrls.length} image${newUrls.length === 1 ? "" : "s"}`
      );
    }
  };

  const handleUploadBegin = () => {
    setIsUploading(true);
  };

  const handleUploadError = (error: Error) => {
    setIsUploading(false);
    toast.error(uploadErrorMessage(error));
  };

  const removeImage = (index: number) => {
    const url = editImageUrls[index];
    if (!url) {
      return;
    }
    // Keys are only stored for uploads, so a GitHub preview shifts the indexes:
    // find the key by URL, and use the index only when nothing shifted it.
    const key =
      imageKeyForUrl(url, editImageKeys) ??
      (editImageKeys.length === editImageUrls.length
        ? editImageKeys[index]
        : null);
    setEditImageUrls((prev) => prev.filter((_, i) => i !== index));
    if (key) {
      setEditImageKeys((prev) => prev.filter((item) => item !== key));
    }
  };

  return (
    <Card>
      <CardContent className="p-6">
        <h3 className="mb-6 text-xl font-semibold">Edit Project</h3>
        <div className="space-y-6">
          <div className="space-y-2">
            <Label htmlFor="edit-title">Project Title *</Label>
            <Input
              disabled={isSaving}
              id="edit-title"
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  title: e.target.value,
                })
              }
              placeholder="Enter project title"
              value={editFormData.title}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-tagline">Tagline</Label>
            <Input
              disabled={isSaving}
              id="edit-tagline"
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  tagline: e.target.value,
                })
              }
              placeholder="A short tagline that describes your project"
              value={editFormData.tagline}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-description">Description *</Label>
            <Textarea
              disabled={isSaving}
              id="edit-description"
              maxLength={MAX_DESCRIPTION_LENGTH}
              onChange={(e) =>
                setEditFormData({
                  ...editFormData,
                  description: e.target.value,
                })
              }
              placeholder="Describe your project, its features, and what makes it special"
              rows={4}
              value={editFormData.description}
            />
            <div className="flex items-center justify-between text-sm">
              <p className="text-muted-foreground">
                Max {MAX_DESCRIPTION_LENGTH} characters
              </p>
              <span
                className={`font-medium ${getDescriptionCountClass(
                  editFormData.description.length
                )}`}
              >
                {editFormData.description.length}/{MAX_DESCRIPTION_LENGTH}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-category">Category *</Label>
            <Select
              disabled={isSaving}
              onValueChange={(value) =>
                setEditFormData({ ...editFormData, category: value })
              }
              value={editFormData.category}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.length > 0 ? (
                  categories.map((category) => (
                    <SelectItem key={category.id} value={category.name}>
                      {category.display_name}
                    </SelectItem>
                  ))
                ) : (
                  <SelectItem disabled value="no-categories">
                    No categories available
                  </SelectItem>
                )}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="edit-website">Website URL</Label>
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              disabled={isSaving}
              id="edit-website"
              inputMode="url"
              onChange={(e) => setEditWebsiteUrl(e.target.value)}
              placeholder="your-project.com"
              spellCheck={false}
              type="text"
              value={editWebsiteUrl}
            />
            <p className="text-muted-foreground mt-1 text-xs">
              <WebsiteUrlHint url={editWebsiteUrl} />
            </p>
          </div>

          <div className="space-y-2">
            <p className={LABEL_TEXT_CLASS}>Favicon</p>
            <div className="flex items-center gap-2">
              <Image
                alt="Website favicon"
                className="h-4 w-4 flex-shrink-0"
                height={16}
                onError={() => setEditFaviconUrl("")}
                src={editFaviconUrl || getFaviconUrl(editWebsiteUrl)}
                width={16}
              />
              <p className="text-muted-foreground text-xs">
                Updated automatically from your website URL.
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <p className={LABEL_TEXT_CLASS}>Tech Stack / Tags</p>
            <MultipleSelector
              commandProps={{
                label: "Select tech stack",
              }}
              creatable
              defaultOptions={TECH_STACK_OPTIONS}
              disabled={isSaving}
              emptyIndicator={
                <p className="text-muted-foreground text-center text-sm">
                  No technologies found.
                </p>
              }
              maxSelected={MAX_TAG_COUNT}
              onChange={setSelectedEditTags}
              placeholder="Select technologies..."
              value={selectedEditTags}
            />
          </div>

          <div className="space-y-2">
            <p className={LABEL_TEXT_CLASS}>
              Project Screenshots (up to {MAX_IMAGE_COUNT})
            </p>
            <div className="border-border rounded-lg border p-4">
              {editImageUrls.length > 0 && (
                <div className="mb-4">
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
                    {editImageUrls.map((url, index) => (
                      <div className="relative" key={url}>
                        <div className="aspect-video overflow-hidden rounded-lg">
                          <Image
                            alt={`Screenshot ${index + 1}`}
                            className="h-full w-full object-cover"
                            layout="fullWidth"
                            src={url}
                          />
                        </div>
                        <Button
                          aria-label={`Remove screenshot ${index + 1}`}
                          className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                          disabled={isSaving}
                          onClick={() => removeImage(index)}
                          size="icon"
                          type="button"
                          variant="destructive"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                        <span className="absolute bottom-1 left-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white">
                          {index + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="text-muted-foreground mb-3 flex items-center justify-between text-sm">
                <span>
                  {editImageUrls.length} image
                  {editImageUrls.length === 1 ? "" : "s"}
                </span>
                {editImageUrls.length < MAX_IMAGE_COUNT && (
                  <span>
                    {MAX_IMAGE_COUNT - editImageUrls.length} more can be added
                  </span>
                )}
              </div>

              {editImageUrls.length < MAX_IMAGE_COUNT && (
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
                        return <div>Add Images</div>;
                      }
                      return "Getting ready...";
                    },
                    allowedContent({
                      ready,
                      fileTypes,
                      isUploading: uploading,
                    }) {
                      if (!ready) {
                        return "Checking what you allow";
                      }
                      if (uploading) {
                        return "Uploading...";
                      }
                      return `${fileTypes.join(", ")} (max ${MAX_IMAGE_COUNT} total)`;
                    },
                  }}
                  endpoint="projectImageUploader"
                  onBeforeUploadBegin={compressImageFiles}
                  onClientUploadComplete={handleUploadComplete}
                  onUploadBegin={handleUploadBegin}
                  onUploadError={handleUploadError}
                />
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button
              disabled={
                !(
                  editFormData.title.trim() && editFormData.description.trim()
                ) ||
                editFormData.description.length > MAX_DESCRIPTION_LENGTH ||
                editImageUrls.length === 0 ||
                isSaving ||
                isUploading
              }
              onClick={handleSaveEdit}
            >
              {isSaving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
            <Button disabled={isSaving} onClick={onClose} variant="outline">
              Cancel
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
