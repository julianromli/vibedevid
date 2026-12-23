import { VideoVibeCodingManager } from "@/components/ui/video-vibe-coding-manager";
import type { AdminVibeVideo } from "@/lib/actions/admin/vibe-videos";

export interface VideosBoardProps {
  error?: string;
  videos: AdminVibeVideo[];
}

export default function VideosPage({ videos, error }: VideosBoardProps) {
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-center">
        <div className="text-destructive">Failed to load videos</div>
        <div className="text-muted-foreground mt-1 text-sm">{error}</div>
      </div>
    );
  }

  return <VideoVibeCodingManager initialVideos={videos} />;
}
