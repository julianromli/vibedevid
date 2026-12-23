import { Eye } from "lucide-react";
import type { ComponentProps } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PostContent } from "./post-content";

interface PreviewPost {
  author?: {
    display_name: string;
    avatar_url?: string;
  };
  content: ComponentProps<typeof PostContent>["post"]["content"];
  cover_image?: string;
  excerpt?: string;
  title: string;
}

interface PreviewDialogProps {
  /** Called when the dialog opens, so the preview shows the current draft. */
  getPost: () => PreviewPost;
}

export function PreviewDialog({ getPost }: PreviewDialogProps) {
  const [post, setPost] = useState<PreviewPost | null>(null);

  return (
    <Dialog
      onOpenChange={(open) => setPost(open ? getPost() : null)}
      open={post !== null}
    >
      <DialogTrigger asChild>
        <Button type="button" variant="ghost">
          <Eye className="mr-2 h-4 w-4" />
          Preview
        </Button>
      </DialogTrigger>
      {/* The preview itself is the content; there is nothing to describe. */}
      <DialogContent
        aria-describedby={undefined}
        className="h-[90vh] max-w-5xl overflow-y-auto pt-10"
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Post Preview</DialogTitle>
        </DialogHeader>
        {post ? (
          <PostContent
            post={{
              ...post,
              published_at: new Date().toISOString(),
              read_time_minutes: Math.ceil(
                JSON.stringify(post.content).split(" ").length / 200
              ),
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
