"use client";

import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { toast } from "sonner";
import { BlogGuideModal } from "@/components/blog/blog-guide-modal";
import { CoverImageUploader } from "@/components/blog/cover-image-uploader";
import { PreviewDialog } from "@/components/blog/preview-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Option } from "@/components/ui/multiselect";
import MultipleSelector from "@/components/ui/multiselect";
import { Navbar } from "@/components/ui/navbar";
import {
  createBlogPostFn,
  getTagsFn,
  updateBlogPostFn,
} from "@/lib/actions/blog.functions";
import { useRouter } from "@/lib/navigation";
import type { User } from "@/types/homepage";

const NovelEditor = lazy(() =>
  import("@/components/blog/novel-editor").then((mod) => ({
    default: mod.NovelEditor,
  }))
);

function EditorSkeleton() {
  return (
    <div className="bg-card flex min-h-[400px] items-center justify-center overflow-hidden rounded-lg border">
      <div className="text-muted-foreground">Loading editor...</div>
    </div>
  );
}

type EditorContent = Record<string, unknown>;

interface EditorRef {
  getContent: () => EditorContent;
  setContent: (content: EditorContent) => void;
}

/** Post fields the editor reads when editing (see `getPostForEdit`). */
interface BlogEditorInitialData {
  content?: object | null;
  cover_image?: string | null;
  excerpt?: string | null;
  id?: string;
  slug?: string;
  tags?: string[];
  title?: string;
}

interface SaveResult {
  error?: string;
  slug?: string;
  success: boolean;
}

const EMPTY_DOC: EditorContent = { type: "doc", content: [] };

interface BlogEditorClientProps {
  initialData?: BlogEditorInitialData;
  mode?: "create" | "edit";
  user: User;
}

/**
 * Validates the cover image field. Returns `false` (after showing an error
 * toast) when saving must stop, otherwise the parsed URL or null when empty.
 */
function checkCoverImage(
  coverImage: string
): { url: string; isHttp: boolean } | null | false {
  const trimmedCoverImage = coverImage.trim();
  const parsedCoverImageUrl = trimmedCoverImage
    ? parseHttpOrHttpsUrl(trimmedCoverImage)
    : null;

  if (trimmedCoverImage && !parsedCoverImageUrl) {
    toast.error("Cover image URL must be http(s)");
    return false;
  }

  if (parsedCoverImageUrl?.isHttp) {
    toast.info("Cover image uses http:// and may fail to load on HTTPS");
  }

  return parsedCoverImageUrl;
}

type BlogPostPayload = Parameters<typeof createBlogPostFn>[0]["data"];

/**
 * Serializes the editor document. Returns null (after an error toast) when the
 * content is too short for the requested status.
 */
function serializeEditorContent(
  editor: EditorRef | null,
  status: "published" | "draft"
): string | null {
  const editorContent = editor ? editor.getContent() : EMPTY_DOC;

  // Log content before saving for debugging
  console.log(
    "[BlogEditorClient] Content before save:",
    JSON.stringify(editorContent, null, 2)
  );

  const contentJson = JSON.stringify(editorContent);
  const minLength = status === "draft" ? 10 : 100;
  if (contentJson.length < minLength) {
    toast.error("Content is too short");
    return null;
  }
  return contentJson;
}

function persistPost(
  mode: "create" | "edit",
  editId: string | undefined,
  postData: BlogPostPayload
): Promise<SaveResult> {
  if (mode === "edit" && editId) {
    return updateBlogPostFn({ data: { id: editId, data: postData } });
  }
  return createBlogPostFn({ data: postData });
}

/**
 * Pre-save checks. Returns `false` (after an error toast) when saving must
 * stop, otherwise the parsed cover image URL (null when empty).
 */
function validateBeforeSave(
  title: string,
  isUploadingCover: boolean,
  coverImage: string
): ReturnType<typeof checkCoverImage> {
  if (!title.trim()) {
    toast.error("Please add a title");
    return false;
  }

  if (isUploadingCover) {
    toast.error("Please wait for cover upload to finish");
    return false;
  }

  return checkCoverImage(coverImage);
}

/** Where to go after a successful save, or null to stay on the editor. */
function redirectAfterSave(
  mode: "create" | "edit",
  status: "published" | "draft",
  slug: string | undefined
): string | null {
  if (status === "published") {
    return `/blog/${slug}`;
  }
  return mode === "create" ? "/dashboard/posts" : null;
}

function parseHttpOrHttpsUrl(
  rawUrl: string
): { url: string; isHttp: boolean } | null {
  try {
    const parsed = new URL(rawUrl);

    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }

    return { url: parsed.toString(), isHttp: parsed.protocol === "http:" };
  } catch {
    return null;
  }
}

export default function BlogEditorClient({
  user,
  initialData,
  mode = "create",
}: BlogEditorClientProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialData?.title || "");
  const [excerpt, setExcerpt] = useState(initialData?.excerpt || "");
  const [coverImage, setCoverImage] = useState(initialData?.cover_image || "");
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [saving, setSaving] = useState(false);
  const editorRef = useRef<EditorRef>(null);

  // Tags state
  const [selectedTags, setSelectedTags] = useState<Option[]>(
    initialData?.tags?.map((t) => ({ label: t, value: t })) || []
  );

  // Memoize content for preview
  const [currentContent, setCurrentContent] = useState<EditorContent>(
    (initialData?.content as EditorContent | null | undefined) || EMPTY_DOC
  );

  const initialEditorContent = useMemo(
    () =>
      (initialData?.content as EditorContent | null | undefined) || EMPTY_DOC,
    [initialData]
  );

  useEffect(() => {
    console.log("[BlogEditorClient] User authenticated:", user.id);
  }, [user]);

  const handleSave = useCallback(
    async (status: "published" | "draft") => {
      const parsedCoverImageUrl = validateBeforeSave(
        title,
        isUploadingCover,
        coverImage
      );
      if (parsedCoverImageUrl === false) {
        return;
      }

      const contentJson = serializeEditorContent(editorRef.current, status);
      if (contentJson === null) {
        return;
      }

      setSaving(true);

      try {
        const postData: BlogPostPayload = {
          title: title.trim(),
          excerpt: excerpt.trim() || undefined,
          content: contentJson,
          cover_image: parsedCoverImageUrl?.url || undefined,
          status,
          tags: selectedTags.map((t) => t.label),
        };

        const result = await persistPost(mode, initialData?.id, postData);

        if (result.success) {
          toast.success(
            status === "published" ? "Post published!" : "Draft saved!"
          );

          const finalSlug = result.slug || initialData?.slug;
          console.log("[BlogEditor] Redirecting with slug:", finalSlug);

          const redirectTo = redirectAfterSave(mode, status, finalSlug);
          if (redirectTo) {
            router.navigate({ to: redirectTo });
          }
        } else {
          toast.error(result.error ?? "Failed to save");
        }
      } catch {
        toast.error("Something went wrong");
      } finally {
        setSaving(false);
      }
    },
    [
      title,
      excerpt,
      coverImage,
      isUploadingCover,
      router,
      mode,
      initialData,
      selectedTags,
    ]
  );

  const handleEditorChange = useCallback((json: EditorContent) => {
    setCurrentContent(json);
  }, []);

  const handleTagSearch = async (query: string): Promise<Option[]> => {
    const tags = await getTagsFn({ data: { query } });
    return tags.map((t) => ({ label: t.name, value: t.name }));
  };

  return (
    <div className="bg-background min-h-screen">
      <Navbar isLoggedIn={true} user={user} />

      <main className="py-12">
        <div className="mx-auto max-w-4xl px-4">
          <div className="mb-8 flex items-center justify-between">
            <h1 className="text-3xl font-bold">
              {mode === "edit" ? "Edit Post" : "Write a Post"}
            </h1>
            <div className="flex gap-3">
              <PreviewDialog
                post={{
                  title,
                  excerpt,
                  cover_image: coverImage,
                  content: currentContent,
                  author: {
                    display_name: user.name,
                    avatar_url: user.avatar,
                  },
                }}
              />
              <Button
                disabled={saving || isUploadingCover}
                onClick={() => handleSave("draft")}
                variant="outline"
              >
                {saving ? "Saving..." : "Save Draft"}
              </Button>
              <Button
                disabled={saving || isUploadingCover}
                onClick={() => handleSave("published")}
              >
                {saving ? "Publishing..." : "Publish"}
              </Button>
            </div>
          </div>

          <div className="space-y-6" data-editor>
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                className="text-lg font-semibold md:text-lg"
                id="title"
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Give your post a catchy title"
                value={title}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="excerpt">Excerpt (optional)</Label>
              <Input
                id="excerpt"
                onChange={(e) => setExcerpt(e.target.value)}
                placeholder="A brief summary of your post"
                value={excerpt}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="tags">Tags</Label>
              <MultipleSelector
                creatable
                emptyIndicator={
                  <p className="text-muted-foreground text-center text-sm">
                    No tags found.
                  </p>
                }
                inputProps={{ id: "tags" }}
                onChange={setSelectedTags}
                onSearch={handleTagSearch}
                placeholder="Add tags..."
                value={selectedTags}
              />
            </div>

            <CoverImageUploader
              disabled={saving}
              isUploading={isUploadingCover}
              onChange={setCoverImage}
              onUploadComplete={(url) => {
                setIsUploadingCover(false);
                setCoverImage(url);
                toast.success("Cover image uploaded");
              }}
              onUploadError={(error: Error) => {
                setIsUploadingCover(false);
                toast.error(`Upload failed: ${error.message}`);
              }}
              onUploadStart={() => setIsUploadingCover(true)}
              value={coverImage}
            />

            <div className="space-y-2">
              {/* Not a <label>: the rich-text editor has no single form control to point at. */}
              <p className="flex items-center gap-2 text-sm leading-none font-medium select-none">
                Content
              </p>
              <Suspense fallback={<EditorSkeleton />}>
                <NovelEditor
                  content={initialEditorContent}
                  onChange={handleEditorChange}
                  ref={editorRef}
                />
              </Suspense>
            </div>
          </div>
        </div>
      </main>
      <BlogGuideModal />
    </div>
  );
}
