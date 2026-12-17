"use client";

import { Image } from "@unpic/react";
import {
  AlertCircle,
  Calendar,
  Edit,
  ExternalLink,
  Eye,
  Loader2,
  RotateCcw,
  Trash2,
  Youtube,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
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

interface VibeVideoData {
  createdAt: string;
  description: string;
  id: string;
  position: number;
  publishedAt: string;
  thumbnail: string;
  title: string;
  updatedAt: string;
  videoId: string;
  viewCount: string;
}

export function VideoVibeCodingManager() {
  const [youtubeUrl, setYoutubeUrl] = useState("");
  const [videoData, setVideoData] = useState<VideoData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Current videos management
  const [currentVideos, setCurrentVideos] = useState<VibeVideoData[]>([]);
  const [videosLoading, setVideosLoading] = useState(true);
  const [videosError, setVideosError] = useState<string | null>(null);

  // Edit mode state
  const [editingVideo, setEditingVideo] = useState<VibeVideoData | null>(null);
  const [editFormData, setEditFormData] = useState<Partial<VibeVideoData>>({});
  const [editYoutubeUrl, setEditYoutubeUrl] = useState("");
  const [editFetching, setEditFetching] = useState(false);
  const [editFetchError, setEditFetchError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!youtubeUrl.trim()) {
      setError("Masukkan URL YouTube dulu cuy! 🤔");
      return;
    }

    const videoId = extractYouTubeVideoId(youtubeUrl);
    if (!videoId) {
      setError("URL YouTube tidak valid nih. Pastiin format yang benar ya! 😅");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/youtube", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: youtubeUrl }),
      });

      if (!response.ok) {
        throw new Error("Gagal fetch data video");
      }

      const data = await response.json();
      setVideoData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Terjadi error nih cuy 😕");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setYoutubeUrl("");
    setVideoData(null);
    setError(null);
  };

  // Fetch current videos dari database
  const fetchCurrentVideos = async () => {
    try {
      setVideosLoading(true);
      const response = await fetch("/api/vibe-videos");

      if (!response.ok) {
        throw new Error("Failed to fetch videos");
      }

      const data = await response.json();
      setCurrentVideos(data.videos || []);
      setVideosError(null);
    } catch (err) {
      setVideosError(
        err instanceof Error ? err.message : "Error fetching videos"
      );
    } finally {
      setVideosLoading(false);
    }
  };

  // Load videos on component mount
  useEffect(() => {
    fetchCurrentVideos();
  }, []);

  // Handle add video ke database
  const handleAddToDatabase = async () => {
    if (!videoData) {
      return;
    }

    try {
      setLoading(true);
      const response = await fetch("/api/vibe-videos", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: videoData.title,
          description: videoData.description,
          thumbnail: videoData.thumbnail,
          video_id: videoData.videoId,
          published_at: videoData.publishedAt,
          view_count: videoData.views.toString(),
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to add video");
      }

      // Refresh current videos list
      await fetchCurrentVideos();

      // Reset form
      resetForm();

      setError(null);
      // Show success message (optional)
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Error adding video to database"
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle delete video
  const handleDeleteVideo = async (videoId: string) => {
    try {
      const response = await fetch(`/api/vibe-videos/${videoId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to delete video");
      }

      // Refresh current videos list
      await fetchCurrentVideos();
      setVideosError(null);
    } catch (err) {
      setVideosError(
        err instanceof Error ? err.message : "Error deleting video"
      );
    }
  };

  // Handle update video
  const handleUpdateVideo = async (
    videoId: string,
    updateData: Partial<VibeVideoData>
  ) => {
    try {
      const response = await fetch(`/api/vibe-videos/${videoId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: updateData.title,
          description: updateData.description,
          thumbnail: updateData.thumbnail,
          video_id: updateData.videoId,
          published_at: updateData.publishedAt,
          view_count: updateData.viewCount,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Failed to update video");
      }

      // Refresh current videos list
      await fetchCurrentVideos();
      setEditingVideo(null);
      setEditFormData({});
      setVideosError(null);
    } catch (err) {
      setVideosError(
        err instanceof Error ? err.message : "Error updating video"
      );
    }
  };

  // Handle edit mode
  const startEditing = (video: VibeVideoData) => {
    setEditingVideo(video);
    setEditFormData({
      title: video.title,
      description: video.description,
      thumbnail: video.thumbnail,
      videoId: video.videoId,
      publishedAt: video.publishedAt,
      viewCount: video.viewCount,
    });
  };

  const cancelEditing = () => {
    setEditingVideo(null);
    setEditFormData({});
    setEditYoutubeUrl("");
    setEditFetching(false);
    setEditFetchError(null);
  };

  // Handle fetch YouTube data in edit mode
  const handleEditFetchYoutube = async () => {
    if (!editYoutubeUrl.trim()) {
      setEditFetchError("Masukkan URL YouTube dulu cuy! 🤔");
      return;
    }

    const videoId = extractYouTubeVideoId(editYoutubeUrl);
    if (!videoId) {
      setEditFetchError(
        "URL YouTube tidak valid nih. Pastiin format yang benar ya! 😅"
      );
      return;
    }

    setEditFetching(true);
    setEditFetchError(null);

    try {
      const response = await fetch("/api/youtube", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url: editYoutubeUrl }),
      });

      if (!response.ok) {
        throw new Error("Gagal fetch data video");
      }

      const data = await response.json();

      // Auto-populate form fields with fetched data
      setEditFormData((prev) => ({
        ...prev,
        title: data.title,
        description: data.description,
        thumbnail: data.thumbnail,
        videoId: data.videoId,
        publishedAt: data.publishedAt,
        viewCount: data.views.toString(),
      }));

      setEditFetchError(null);
    } catch (err) {
      setEditFetchError(
        err instanceof Error ? err.message : "Terjadi error nih cuy 😕"
      );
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
              <Label className="form-label-enhanced" htmlFor="youtube-url">
                YouTube URL
              </Label>
              <Input
                className="form-input-enhanced"
                id="youtube-url"
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=example atau https://youtu.be/example"
                type="url"
                value={youtubeUrl}
              />
              <p className="form-helper-text text-xs">
                Support berbagai format URL YouTube (watch, youtu.be, shorts,
                dll) 🎯
              </p>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
              <Button
                className="flex w-full items-center justify-center gap-2 sm:w-auto"
                disabled={loading}
                type="submit"
              >
                {loading ? (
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

              {videoData && (
                <Button
                  className="w-full sm:w-auto"
                  onClick={resetForm}
                  type="button"
                  variant="outline"
                >
                  Reset
                </Button>
              )}
            </div>
          </form>

          {error && (
            <Alert className="mt-4" variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Loading Skeleton */}
      {loading && (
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
      )}

      {/* Video Data Preview */}
      {videoData && !loading && (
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
                <Label className="text-muted-foreground text-sm font-medium">
                  Title
                </Label>
                <h3 className="mt-1 text-lg font-semibold">
                  {videoData.title}
                </h3>
              </div>

              <div>
                <Label className="text-muted-foreground text-sm font-medium">
                  Description
                </Label>
                <p className="text-muted-foreground mt-1 line-clamp-3 text-sm">
                  {videoData.description}
                </p>
              </div>

              <div>
                <Label className="text-muted-foreground text-sm font-medium">
                  Channel
                </Label>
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
                <Label className="text-muted-foreground text-sm font-medium">
                  Video ID
                </Label>
                <code className="mt-1 block font-mono text-sm">
                  {videoData.videoId}
                </code>
              </div>
            </div>

            {/* Actions */}
            <div className="border-t pt-4">
              <Button
                className="w-full"
                disabled={loading}
                onClick={handleAddToDatabase}
              >
                {loading ? (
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
      )}

      {/* Current Videos Management Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2">
              <Youtube className="h-5 w-5 shrink-0 text-red-500" />
              <span>Current Videos on Homepage</span>
            </div>
            <Button
              className="w-full shrink-0 sm:w-auto"
              disabled={videosLoading}
              onClick={fetchCurrentVideos}
              size="sm"
              variant="outline"
            >
              {videosLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              Refresh
            </Button>
          </CardTitle>
          <CardDescription>
            Manage video yang tampil di homepage. Total: {currentVideos.length}{" "}
            videos
          </CardDescription>
        </CardHeader>
        <CardContent>
          {videosError && (
            <Alert className="mb-4" variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{videosError}</AlertDescription>
            </Alert>
          )}

          {videosLoading ? (
            <div className="space-y-4">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:gap-4 sm:p-4"
                  key={index}
                >
                  <Skeleton className="mx-auto h-20 w-full max-w-[160px] rounded sm:mx-0 sm:h-16 sm:w-24 sm:max-w-none" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <div className="flex justify-end gap-2 sm:flex-col sm:justify-start">
                    <Skeleton className="h-8 w-8" />
                    <Skeleton className="h-8 w-8" />
                  </div>
                </div>
              ))}
            </div>
          ) : currentVideos.length > 0 ? (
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
                    {editingVideo?.id === video.id ? (
                      // Edit Mode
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
                              onChange={(e) =>
                                setEditYoutubeUrl(e.target.value)
                              }
                              placeholder="https://www.youtube.com/watch?v=example"
                              value={editYoutubeUrl}
                            />
                            <Button
                              className="h-8 w-full shrink-0 px-3 sm:w-auto"
                              disabled={editFetching}
                              onClick={handleEditFetchYoutube}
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
                          {editFetchError && (
                            <p className="text-destructive text-xs">
                              {editFetchError}
                            </p>
                          )}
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
                      editingVideo?.id === video.id
                        ? "flex gap-2 sm:shrink-0 sm:flex-col"
                        : "flex justify-end gap-2 sm:shrink-0 sm:flex-col sm:justify-start"
                    }
                  >
                    {editingVideo?.id === video.id ? (
                      // Edit Mode Actions
                      <>
                        <Button
                          className="flex-1 sm:flex-none"
                          disabled={!editFormData.title?.trim()}
                          onClick={() =>
                            handleUpdateVideo(video.id, editFormData)
                          }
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
                              size="sm"
                              variant="danger-subtle"
                            >
                              <Trash2 className="h-3 w-3" />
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
                                className="bg-destructive text-destructive-foreground hover:bg-destructive-hover"
                                onClick={() => handleDeleteVideo(video.id)}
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
          ) : (
            <div className="text-muted-foreground py-8 text-center">
              <Youtube className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>Belum ada video yang ditambahkan.</p>
              <p className="text-sm">
                Tambahkan video pertama menggunakan form di atas!
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
