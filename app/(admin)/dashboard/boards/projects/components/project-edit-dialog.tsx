"use client";

import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { AdminProject } from "@/lib/actions/admin/projects";
import { adminUpdateProjectFn } from "@/lib/actions/admin/projects.functions";
import {
  isValidProjectWebsiteUrl,
  normalizeProjectWebsiteUrl,
} from "@/lib/project-url";

interface ProjectEditDialogProps {
  onOpenChange: (open: boolean) => void;
  open: boolean;
  project: AdminProject;
}

export function ProjectEditDialog({
  project,
  open,
  onOpenChange,
}: ProjectEditDialogProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: project.title,
    description: project.description || "",
    tagline: project.tagline || "",
    website_url: project.website_url || "",
    image_url: project.image_url || "",
    featured: project.featured,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await adminUpdateProjectFn({
        data: { projectId: project.id, updates: formData },
      });

      if (result.success) {
        toast.success("Project updated successfully");
        onOpenChange(false);
        router.invalidate();
      } else {
        toast.error(result.error || "Failed to update project");
      }
    } catch (error) {
      toast.error("An error occurred");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>
            Make changes to the project. Click save when you&apos;re done.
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
            <Label htmlFor="tagline">Tagline</Label>
            <Input
              id="tagline"
              onChange={(e) =>
                setFormData({ ...formData, tagline: e.target.value })
              }
              placeholder="Short project tagline"
              value={formData.tagline}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              rows={4}
              value={formData.description}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="website_url">Website URL</Label>
            <Input
              autoCapitalize="none"
              autoCorrect="off"
              id="website_url"
              inputMode="url"
              onChange={(e) =>
                setFormData({ ...formData, website_url: e.target.value })
              }
              placeholder="your-project.com"
              spellCheck={false}
              type="text"
              value={formData.website_url}
            />
            <p className="text-muted-foreground mt-1 text-xs">
              {formData.website_url.trim() ? (
                normalizeProjectWebsiteUrl(formData.website_url) &&
                normalizeProjectWebsiteUrl(formData.website_url) !==
                  formData.website_url.trim() ? (
                  `Will be saved as ${normalizeProjectWebsiteUrl(formData.website_url)}`
                ) : isValidProjectWebsiteUrl(formData.website_url) ? (
                  "Looking good! ✨"
                ) : (
                  <span className="text-destructive">
                    Enter a valid website URL or leave it empty
                  </span>
                )
              ) : (
                "Optional. You can paste a full URL or just type google.com and we’ll save it as https://google.com."
              )}
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="image_url">Image URL</Label>
            <Input
              id="image_url"
              onChange={(e) =>
                setFormData({ ...formData, image_url: e.target.value })
              }
              placeholder="https://example.com/image.jpg"
              type="url"
              value={formData.image_url}
            />
          </div>

          <div className="flex items-center justify-between rounded-lg border p-4">
            <div className="space-y-0.5">
              <Label htmlFor="featured">Featured Project</Label>
              <p className="text-muted-foreground text-sm">
                Featured projects appear prominently on the homepage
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
