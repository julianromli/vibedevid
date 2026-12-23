import { Image } from "@unpic/react";
import {
  AlertCircle,
  Calendar,
  Edit,
  ExternalLink,
  Eye,
  Loader2,
  Trash2,
  Youtube,
} from "lucide-react";
import type React from "react";
import { useState } from "react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import type { AdminVibeVideo } from "@/lib/actions/admin/vibe-videos";
import {
  createVibeVideoFn,
  deleteVibeVideoFn,
  updateVibeVideoFn,
} from "@/lib/actions/admin/vibe-videos.functions";
import { extractYouTubeVideoId } from "@/lib/youtube-utils";

interface VideoData {
  channelTitle: string;
  description: string;
  publishedAt: string;
  thumbnail: string;
  title: string;
  url: string;
  videoId: string;
  views: number;
}

type EditableFields = Pick<
  AdminVibeVideo,
  | "title"
  | "description"
  | "thumbnail"
  | "videoId"
  | "publishedAt"
  | "viewCount"
>;

/** Video details from /api/youtube; throws a user-facing message on failure. */
async function fetchYoutubeMeta(url: string): Promise<VideoData> {
  if (!url.trim()) {
    throw new Error("Masukkan URL YouTube dulu cuy! 🤔");
  }
  if (!extractYouTubeVideoId(url)) {
    throw new Error(
      "URL YouTube tidak valid nih. Pastiin format yang benar ya! 😅"
    );
  }

  const response = await fetch("/api/youtube", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });
  if (!response.ok) {
    throw new Error("Gagal fetch data video");
  }
  return response.json();
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function CurrentVideosEmpty() {
  return (
    <div className="text-muted-foreground py-8 text-center">
      <Youtube className="mx-auto mb-4 h-12 w-12 opacity-50" />
      <p>Belum ada video yang ditambahkan.</p>
      <p className="text-sm">
        Tambahkan video pertama menggunakan form di atas!
      </p>
    </div>
  );
}

interface VideoEditFieldsProps {
  editFetchError: string | null;
  editFetching: boolean;
  editFormData: Partial<EditableFields>;
  editYoutubeUrl: string;
  onEditYoutubeUrlChange: (value: string) => void;
  onFetchYoutube: () => void;
  setEditFormData: React.Dispatch<
    React.SetStateAction<Partial<EditableFields>>
  >;
}

function VideoEditFields({
  editFetchError,
  editFetching,
  editFormData,
  editYoutubeUrl,
  onEditYoutubeUrlChange,
  onFetchYoutube,
  setEditFormData,
}: VideoEditFieldsProps) {
  return (
    <div className="space-y-2">
      {/* YouTube URL Fetch Section */}
      <div className="border-border bg-muted space-y-2 rounded-lg border p-3">
        <div className="text-foreground flex items-center gap-2 text-sm font-medium">
          <Youtube className="h-4 w-4" />
          Replace with YouTube URL
        </div>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Input
            className="h-8 min-w-0 flex-1"
            onChange={(e) => onEditYoutubeUrlChange(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=example"
            value={editYoutubeUrl}
          />
          <Button
            className="h-8 w-full shrink-0 px-3 sm:w-auto"
            disabled={editFetching}
            onClick={onFetchYoutube}
            size="sm"
          >
            {editFetching ? (
              <>
                <Loader2 className="mr-1 h-3 w-3 animate-spin" />
                Fetching...
              </>
            ) : (
              <>
                <Youtube className="mr-1 h-3 w-3" />
                Fetch
              </>
            )}
          </Button>
        </div>
        {editFetchError ? (
          <p className="text-destructive text-xs">{editFetchError}</p>
        ) : null}
      </div>

      {/* Manual Edit Fields */}
      <Input
        aria-label="Video title"
        className="font-medium"
        onChange={(e) =>
          setEditFormData((prev) => ({
            ...prev,
            title: e.target.value,
          }))
        }
        placeholder="Video title"
        value={editFormData.title || ""}
      />
      <Textarea
        aria-label="Video description"
        className="h-16 resize-none"
        onChange={(e) =>
          setEditFormData((prev) => ({
            ...prev,
            description: e.target.value,
          }))
        }
        placeholder="Video description"
        value={editFormData.description || ""}
      />
      <div className="text-muted-foreground flex flex-col gap-2 text-xs sm:flex-row">
        <Input
          aria-label="Views"
          className="h-8 w-full sm:w-24"
          onChange={(e) =>
            setEditFormData((prev) => ({
              ...prev,
              viewCount: e.target.value,
            }))
          }
          placeholder="Views"
          value={editFormData.viewCount || ""}
        />
        <Input
          className="h-8 w-full sm:w-36"
          onChange={(e) =>
            setEditFormData((prev) => ({
              ...prev,
              publishedAt: e.target.value,
            }))
          }
          type="date"
          value={editFormData.publishedAt || ""}
        />
      </div>
    </div>
  );
}

export function VideoVibeCodingManager({
  initialVideos,
}: {
  initialVideos: AdminVibeVideo[];
}) {
  // Add form: fetch details from YouTube, preview, then add to the database.
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [videoData, setVideoData] = useState<VideoData | null>(null);
  const [fetching, setFetching] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Current videos, kept in sync from each mutation's result.
  const [currentVideos, setCurrentVideos] = useState(initialVideos);
  const [videosError, setVideosError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  // Edit mode state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<EditableFields>>({});
  const [saving, setSaving] = useState(false);
  const [editYoutubeUrl, setEditYoutubeUrl] = useState("");
  const [editFetching, setEditFetching] = useState(false);
  const [editFetchError, setEditFetchError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFetching(true);
    setError(null);
    try {
      setVideoData(await fetchYoutubeMeta(youtubeUrl));
    } catch (err) {
      setError(errorMessage(err, "Terjadi error nih cuy 😕"));
    } finally {
      setFetching(false);
    }
  };

  const resetForm = () => {
    setYoutubeUrl("");
    setVideoData(null);
    setError(null);
  };

  const handleAddToDatabase = async () => {
    if (!videoData) {
      return;
    }

    setAdding(true);
    try {
      const result = await createVibeVideoFn({
        data: {
          title: videoData.title,
          description: videoData.description,
          thumbnail: videoData.thumbnail,
          videoId: videoData.videoId,
          publishedAt: videoData.publishedAt,
          viewCount: videoData.views.toString(),
        },
      });
      if (!result.success) {
        throw new Error(result.error);
      }
      setCurrentVideos((prev) => [...prev, result.video]);
      resetForm();
    } catch (err) {
      setError(errorMessage(err, "Error adding video to database"));
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    setDeletingId(videoId);
    try {
      const result = await deleteVibeVideoFn({ data: { id: videoId } });
      if (!result.success) {
        throw new Error(result.error || "Failed to delete video");
      }
      setCurrentVideos((prev) => prev.filter((video) => video.id !== videoId));
      setVideosError(null);
    } catch (err) {
      setVideosError(errorMessage(err, "Error deleting video"));
    } finally {
      setDeletingId(null);
    }
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditFormData({});
    setEditYoutubeUrl("");
    setEditFetching(false);
    setEditFetchError(null);
  };

  const handleUpdateVideo = async (videoId: string) => {
    setSaving(true);
    try {
      const result = await updateVibeVideoFn({
        data: { id: videoId, patch: editFormData },
      });
      if (!result.success) {
        throw new Error(result.error);
      }
      setCurrentVideos((prev) =>
        prev.map((video) => (video.id === videoId ? result.video : video))
      );
      cancelEditing();
      setVideosError(null);
    } catch (err) {
      setVideosError(errorMessage(err, "Error updating video"));
    } finally {
      setSaving(false);
    }
  };

  const startEditing = (video: AdminVibeVideo) => {
    setEditingId(video.id);
    setEditFormData({
      title: video.title,
      description: video.description,
      thumbnail: video.thumbnail,
      videoId: video.videoId,
      publishedAt: video.publishedAt,
      viewCount: video.viewCount,
    });
  };

  // Replace the edited video's fields with fresh YouTube details.
  const handleEditFetchYoutube = async () => {
    setEditFetching(true);
    setEditFetchError(null);
    try {
      const data = await fetchYoutubeMeta(editYoutubeUrl);
      setEditFormData((prev) => ({
        ...prev,
        title: data.title,
        description: data.description,
        thumbnail: data.thumbnail,
        videoId: data.videoId,
        publishedAt: data.publishedAt,
        viewCount: data.views.toString(),
      }));
    } catch (err) {
      setEditFetchError(errorMessage(err, "Terjadi error nih cuy 😕"));
    } finally {
      setEditFetching(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Input Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Youtube className="h-5 w-5 text-red-500" />
            Add YouTube Video
          </CardTitle>
          <CardDescription>
            Masukkan link YouTube untuk otomatis fetch semua detail video! 🎥
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="youtube-url">YouTube URL</Label>
              <Input
                id="youtube-url"
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=example atau https://youtu.be/example"
                type="url"
                value={youtubeUrl}
              />
              <p className="text-muted-foreground text-xs">
                Support berbagai format URL YouTube (watch, youtu.be, shorts,
                dll) 🎯
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              <Button
                className="flex w-full items-center justify-center gap-2 sm:w-auto"
                disabled={fetching}
                type="submit"
              >
                {fetching ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Fetching...
                  </>
                ) : (
                  <>
                    <Youtube className="h-4 w-4" />
                    Fetch Video Data
                  </>
                )}
              </Button>

              {videoData ? (
                <Button
                  className="w-full sm:w-auto"
                  onClick={resetForm}
                  type="button"
                  variant="outline"
                >
                  Reset
                </Button>
              ) : null}
            </div>
          </form>

          {error ? (
            <Alert className="mt-4" variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          ) : null}
        </CardContent>
      </Card>

      {/* Loading Skeleton */}
      {fetching ? (
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-32" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-48 w-full rounded-lg" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <div className="flex gap-4">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-4 w-32" />
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Video Data Preview */}
      {videoData && !fetching ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span>Video Preview ✨</span>
              <Button
                asChild
                className="w-full sm:w-auto"
                size="sm"
                variant="outline"
              >
                <a
                  className="flex items-center gap-1"
                  href={videoData.url}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <ExternalLink className="h-3 w-3" />
                  Watch
                </a>
              </Button>
            </CardTitle>
            <CardDescription>
              Data berhasil di-fetch dari YouTube! 🎉
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Thumbnail */}
            <div className="relative">
              <Image
                alt={videoData.title}
                className="mx-auto w-full max-w-md rounded-lg shadow-lg"
                height={169}
                src={videoData.thumbnail}
                width={300}
              />
            </div>

            {/* Video Details */}
            <div className="space-y-4">
              <div>
                <p className="text-muted-foreground flex items-center gap-2 text-sm leading-none font-medium select-none">
                  Title
                </p>
                <h3 className="mt-1 text-lg font-semibold">
                  {videoData.title}
                </h3>
              </div>

              <div>
                <p className="text-muted-foreground flex items-center gap-2 text-sm leading-none font-medium select-none">
                  Description
                </p>
                <p className="text-muted-foreground mt-1 line-clamp-3 text-sm">
                  {videoData.description}
                </p>
              </div>

              <div>
                <p className="text-muted-foreground flex items-center gap-2 text-sm leading-none font-medium select-none">
                  Channel
                </p>
                <p className="mt-1 font-medium">{videoData.channelTitle}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <Eye className="text-muted-foreground h-4 w-4" />
                  <span className="text-sm">
                    <strong>{videoData.views.toLocaleString()}</strong> views
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="text-muted-foreground h-4 w-4" />
                  <span className="text-sm">
                    {new Date(videoData.publishedAt).toLocaleDateString(
                      "id-ID",
                      {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      }
                    )}
                  </span>
                </div>
              </div>

              <div className="bg-muted/50 rounded-lg p-4">
                <p className="text-muted-foreground flex items-center gap-2 text-sm leading-none font-medium select-none">
                  Video ID
                </p>
                <code className="mt-1 block font-mono text-sm">
                  {videoData.videoId}
                </code>
              </div>
            </div>

            {/* Actions */}
            <div className="border-t pt-4">
              <Button
                className="w-full"
                disabled={adding}
                onClick={handleAddToDatabase}
              >
                {adding ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Adding to Database...
                  </>
                ) : (
                  "Add to Video Vibe Coding Section"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* Current Videos Management Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Youtube className="h-5 w-5 shrink-0 text-red-500" />
            <span>Current Videos on Homepage</span>
          </CardTitle>
          <CardDescription>
            Manage video yang tampil di homepage. Total: {currentVideos.length}{" "}
            videos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {videosError ? (
            <Alert className="mb-4" variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{videosError}</AlertDescription>
            </Alert>
          ) : null}

          {currentVideos.length === 0 ? <CurrentVideosEmpty /> : null}
          {currentVideos.length > 0 ? (
            <div className="space-y-4">
              {currentVideos.map((video) => (
                <div
                  className="hover:bg-muted/50 flex flex-col gap-3 rounded-lg border p-3 transition-colors sm:flex-row sm:gap-4 sm:p-4"
                  key={video.id}
                >
                  {/* Thumbnail */}
                  <div className="flex shrink-0 justify-center sm:justify-start">
                    <Image
                      alt={video.title}
                      className="h-20 w-full max-w-[160px] rounded object-cover sm:h-16 sm:w-24 sm:max-w-none"
                      height={64}
                      src={video.thumbnail}
                      width={96}
                    />
                  </div>

                  {/* Video Info */}
                  <div className="min-w-0 flex-1 sm:min-w-0">
                    {editingId === video.id ? (
                      // Edit Mode
                      <VideoEditFields
                        editFetchError={editFetchError}
                        editFetching={editFetching}
                        editFormData={editFormData}
                        editYoutubeUrl={editYoutubeUrl}
                        onEditYoutubeUrlChange={setEditYoutubeUrl}
                        onFetchYoutube={handleEditFetchYoutube}
                        setEditFormData={setEditFormData}
                      />
                    ) : (
                      // View Mode
                      <div className="space-y-1">
                        <h3 className="line-clamp-2 text-sm font-medium">
                          {video.title}
                        </h3>
                        <p className="text-muted-foreground line-clamp-2 text-xs">
                          {video.description}
                        </p>
                        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
                          <span className="flex items-center gap-1">
                            <Eye className="h-3 w-3 shrink-0" />
                            {video.viewCount} views
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3 shrink-0" />
                            {new Date(video.publishedAt).toLocaleDateString(
                              "id-ID"
                            )}
                          </span>
                          <span className="shrink-0">
                            Position: {video.position}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  <div
                    className={
                      editingId === video.id
                        ? "flex gap-2 sm:shrink-0 sm:flex-col"
                        : "flex justify-end gap-2 sm:shrink-0 sm:flex-col sm:justify-start"
                    }
                  >
                    {editingId === video.id ? (
                      // Edit Mode Actions
                      <>
                        <Button
                          className="flex-1 sm:flex-none"
                          disabled={saving || !editFormData.title?.trim()}
                          onClick={() => handleUpdateVideo(video.id)}
                          size="sm"
                        >
                          Save
                        </Button>
                        <Button
                          className="flex-1 sm:flex-none"
                          onClick={cancelEditing}
                          size="sm"
                          variant="outline"
                        >
                          Cancel
                        </Button>
                      </>
                    ) : (
                      // View Mode Actions
                      <>
                        <Button
                          aria-label="Edit video"
                          onClick={() => startEditing(video)}
                          size="sm"
                          variant="outline"
                        >
                          <Edit className="h-3 w-3" />
                        </Button>

                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button
                              aria-label="Delete video"
                              disabled={deletingId === video.id}
                              size="sm"
                              variant="danger-subtle"
                            >
                              {deletingId === video.id ? (
                                <Loader2 className="h-3 w-3 animate-spin" />
                              ) : (
                                <Trash2 className="h-3 w-3" />
                              )}
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete Video</AlertDialogTitle>
                              <AlertDialogDescription>
                                Yakin mau hapus video "{video.title}"? Action
                                ini tidak bisa di-undo ya cuy!
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleDeleteVideo(video.id)}
                                variant="destructive"
                              >
                                Delete
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>

                        <Button asChild size="sm" variant="outline">
                          <a
                            aria-label="Open on YouTube"
                            href={`https://www.youtube.com/watch?v=${video.videoId}`}
                            rel="noopener noreferrer"
                            target="_blank"
                          >
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
