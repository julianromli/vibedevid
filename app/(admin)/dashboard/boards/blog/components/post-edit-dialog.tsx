"use client";

import { IconX } from "@tabler/icons-react";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AdminPost } from "@/lib/actions/admin/posts";
import { adminUpdatePostFn } from "@/lib/actions/admin/posts.functions";

interface PostEditDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  post: AdminPost;
}

export function PostEditDialog({
  post,
  open,
  onOpenChange,
}: PostEditDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [newTag, setNewTag] = useState("");
  const [formData, setFormData] = useState({
    title: post.title,
    excerpt: post.excerpt || "",
    cover_image: post.cover_image || "",
    status: post.status,
    featured: post.featured,
    read_time_minutes: post.read_time_minutes || 0,
    tags: post.tags,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await adminUpdatePostFn({
        data: { postId: post.id, updates: formData },
      });

      if (result.success) {
        toast.success("Post updated successfully");
        onOpenChange(false);
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to update post");
      }
    } catch {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({ ...formData, tags: [...formData.tags, newTag.trim()] });
      setNewTag("");
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter((tag) => tag !== tagToRemove),
    });
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Post</DialogTitle>
          <DialogDescription>
            Make changes to the blog post. Click save when you&apos;re done.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4 py-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              required
              value={formData.title}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="excerpt">Excerpt</Label>
            <Textarea
              id="excerpt"
              onChange={(e) =>
                setFormData({ ...formData, excerpt: e.target.value })
              }
              placeholder="Brief description of the post"
              rows={3}
              value={formData.excerpt}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cover_image">Cover Image URL</Label>
            <Input
              id="cover_image"
              onChange={(e) =>
                setFormData({ ...formData, cover_image: e.target.value })
              }
              placeholder="https://example.com/image.jpg"
              type="url"
              value={formData.cover_image}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Select
                onValueChange={(value: "draft" | "published" | "archived") =>
                  setFormData({ ...formData, status: value })
                }
                value={formData.status}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="published">Published</SelectItem>
                  <SelectItem value="archived">Archived</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="read_time">Read Time (minutes)</Label>
              <Input
                id="read_time"
                min={1}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    read_time_minutes: Number.parseInt(e.target.value, 10) || 0,
                  })
                }
                type="number"
                value={formData.read_time_minutes}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="new_tag">Tags</Label>
            <div className="flex gap-2">
              <Input
                id="new_tag"
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addTag();
                  }
                }}
                placeholder="Add a tag..."
                value={newTag}
              />
              <Button onClick={addTag} type="button" variant="secondary">
                Add
              </Button>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {formData.tags.map((tag) => (
                <Badge className="gap-1" key={tag} variant="secondary">
                  {tag}
                  <button
                    className="hover:text-destructive ml-1"
                    onClick={() => removeTag(tag)}
                    type="button"
                  >
                    <IconX className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="featured">Featured Post</Label>
              <p className="text-muted-foreground text-sm">
                Featured posts appear prominently on the blog
              </p>
            </div>
            <Switch
              checked={formData.featured}
              id="featured"
              onCheckedChange={(checked) =>
                setFormData({ ...formData, featured: checked })
              }
            />
          </div>

          <DialogFooter>
            <Button
              disabled={isLoading}
              onClick={() => onOpenChange(false)}
              type="button"
              variant="outline"
            >
              Cancel
            </Button>
            <Button disabled={isLoading} type="submit">
              {isLoading ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
