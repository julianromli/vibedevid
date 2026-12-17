"use client";

import { Loader2, Sparkles, Upload } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AvatarUploader } from "@/components/ui/avatar-uploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useSession } from "@/lib/auth/client";
import { useUploadThing } from "@/lib/uploadthing-client";
import { USERNAME_MAX_LENGTH, validateUsername } from "@/lib/username";

/** Same rule the server applies. Unchanged legacy usernames stay valid. */
function usernameErrorMessage(
  username: string,
  original: string
): string | null {
  if (username === original) {
    return null;
  }
  const validation = validateUsername(username);
  if (validation.ok) {
    return null;
  }
  if (validation.error === "reserved") {
    return "This username is reserved. Try another one.";
  }
  return "Use 3-30 lowercase letters, numbers, or underscores.";
}

interface ProfileEditFormData {
  avatar_url: string;
  bio: string;
  displayName: string;
  github_url: string;
  instagram_url: string;
  location: string;
  threads_url: string;
  username: string;
  website: string;
  x_url: string;
}

interface ProfileEditDialogProps {
  defaultValues?: {
    name: string;
    username: string;
    avatar: string;
    bio: string;
    location?: string;
    website?: string;
    github_url?: string;
    x_url?: string;
    instagram_url?: string;
    threads_url?: string;
    twitter_url?: string;
  };
  onOpenChange: (open: boolean) => void;
  onSave: (data: ProfileEditFormData) => Promise<void>;
  open: boolean;
  saving?: boolean;
}

export default function ProfileEditDialog({
  open,
  onOpenChange,
  defaultValues,
  onSave,
  saving = false,
}: ProfileEditDialogProps) {
  const { data: session } = useSession();
  const [formData, setFormData] = useState({
    name: defaultValues?.name || "",
    username: defaultValues?.username || "",
    avatar: defaultValues?.avatar || "",
    bio: defaultValues?.bio || "",
    location: defaultValues?.location || "",
    website: defaultValues?.website || "",
    github_url: defaultValues?.github_url || "",
    x_url: defaultValues?.x_url || defaultValues?.twitter_url || "",
    instagram_url: defaultValues?.instagram_url || "",
    threads_url: defaultValues?.threads_url || "",
  });

  const originalUsername = defaultValues?.username || "";
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [loadingAvatar, setLoadingAvatar] = useState(false);
  const [loadingBio, setLoadingBio] = useState(false);

  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onClientUploadComplete: (res) => {
      const url = res[0]?.url;
      if (url) {
        setFormData((prev) => ({ ...prev, avatar: url }));
        toast.success("Avatar uploaded");
      }
      setLoadingAvatar(false);
    },
    onUploadError: (error) => {
      toast.error(error.message);
      setLoadingAvatar(false);
    },
  });

  const handleAvatarUpload = async (
    file: File
  ): Promise<{ success: boolean }> => {
    if (!session?.user) {
      toast.error("You must be signed in to upload an avatar");
      return { success: false };
    }

    setLoadingAvatar(true);
    await startUpload([file]);
    return { success: true };
  };

  const handleGenerateAvatar = () => {
    setLoadingAvatar(true);
    setTimeout(() => {
      const newAvatar = `https://api.dicebear.com/7.x/identicon/svg?seed=${Math.random().toString(36).slice(7)}`;
      setFormData((prev) => ({ ...prev, avatar: newAvatar }));
      setLoadingAvatar(false);
    }, 1200);
  };

  const handleGenerateBio = () => {
    setLoadingBio(true);
    setTimeout(() => {
      setFormData((prev) => ({
        ...prev,
        bio: "Creative developer blending design and technology to craft seamless experiences.",
      }));
      setLoadingBio(false);
    }, 1500);
  };

  const handleSave = async () => {
    const error = usernameErrorMessage(formData.username, originalUsername);
    setUsernameError(error);
    if (error) {
      document.querySelector<HTMLElement>("#username")?.focus();
      return;
    }

    console.log("[v0] Saving profile with avatar:", formData.avatar);
    console.log("[v0] Full formData:", formData);

    const saveData = {
      displayName: formData.name,
      username: formData.username,
      bio: formData.bio,
      location: formData.location,
      website: formData.website,
      github_url: formData.github_url,
      x_url: formData.x_url,
      instagram_url: formData.instagram_url,
      threads_url: formData.threads_url,
      avatar_url: formData.avatar, // Ensure avatar is included
    };

    console.log("[v0] Data being sent to onSave:", saveData);
    await onSave(saveData);
  };

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <AvatarUploader onUpload={handleAvatarUpload}>
              <Avatar className="border-border h-20 w-20 cursor-pointer rounded-xl border shadow transition-opacity hover:opacity-80">
                <AvatarImage
                  className="object-cover"
                  src={formData.avatar || "/placeholder.svg"}
                />
                <AvatarFallback className="bg-muted">
                  {formData.name
                    ?.split(" ")
                    .map((n) => n[0])
                    .join("") || "U"}
                </AvatarFallback>
              </Avatar>
            </AvatarUploader>
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <Button
                  className="flex items-center gap-2 bg-transparent"
                  disabled={loadingAvatar || isUploading}
                  size="sm"
                  variant="outline"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload</span>
                </Button>
                <Button
                  className="flex items-center gap-2 bg-transparent"
                  disabled={loadingAvatar}
                  onClick={handleGenerateAvatar}
                  size="sm"
                  variant="outline"
                >
                  {loadingAvatar ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Sparkles className="h-4 w-4" />
                  )}
                  <span>AI Generate</span>
                </Button>
              </div>
              <p className="text-muted-foreground text-xs">
                Paste a URL below, or generate with AI
              </p>
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <Label className="text-foreground text-sm" htmlFor="avatar-url">
                Avatar URL
              </Label>
              <Input
                id="avatar-url"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, avatar: e.target.value }))
                }
                placeholder="https://example.com/avatar.png"
                value={formData.avatar}
              />
            </div>
          </div>

          <div className="grid gap-4">
            <div>
              <Label className="text-foreground text-sm" htmlFor="name">
                Full Name
              </Label>
              <Input
                id="name"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder="John Doe"
                value={formData.name}
              />
            </div>
            <div>
              <Label className="text-foreground text-sm" htmlFor="username">
                Username
              </Label>
              <Input
                aria-describedby={usernameError ? "username-error" : undefined}
                aria-invalid={usernameError ? true : undefined}
                autoCapitalize="none"
                autoCorrect="off"
                id="username"
                maxLength={USERNAME_MAX_LENGTH}
                onChange={(e) => {
                  const username = e.target.value.toLowerCase();
                  setFormData((prev) => ({ ...prev, username }));
                  if (usernameError) {
                    setUsernameError(
                      usernameErrorMessage(username, originalUsername)
                    );
                  }
                }}
                placeholder="username"
                spellCheck={false}
                value={formData.username}
              />
              {usernameError ? (
                <p
                  className="text-destructive mt-1 text-sm"
                  id="username-error"
                  role="alert"
                >
                  {usernameError}
                </p>
              ) : null}
            </div>
            <div>
              <Label className="text-foreground text-sm" htmlFor="location">
                Location
              </Label>
              <Input
                id="location"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, location: e.target.value }))
                }
                placeholder="City, Country"
                value={formData.location}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label className="text-foreground text-sm" htmlFor="bio">
                Bio
              </Label>
              <Button
                className="text-muted-foreground flex items-center gap-1 text-xs"
                disabled={loadingBio}
                onClick={handleGenerateBio}
                size="sm"
                variant="ghost"
              >
                {loadingBio ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3" />
                )}
                AI Generate
              </Button>
            </div>
            <Textarea
              id="bio"
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, bio: e.target.value }))
              }
              placeholder="A short description about you..."
              rows={3}
              value={formData.bio}
            />
          </div>

          <div className="grid gap-4">
            <p className="text-foreground flex items-center gap-2 text-sm leading-none font-medium select-none">
              Social Links
            </p>
            <div className="grid gap-3">
              <Input
                aria-label="Website"
                autoComplete="off"
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, website: e.target.value }))
                }
                placeholder="Website or domain"
                spellCheck={false}
                value={formData.website}
              />
              <Input
                aria-label="GitHub"
                autoComplete="off"
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    github_url: e.target.value,
                  }))
                }
                placeholder="GitHub URL or @username"
                spellCheck={false}
                value={formData.github_url}
              />
              <Input
                aria-label="X"
                autoComplete="off"
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    x_url: e.target.value,
                  }))
                }
                placeholder="X URL or @username"
                spellCheck={false}
                value={formData.x_url}
              />
              <Input
                aria-label="Instagram"
                autoComplete="off"
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    instagram_url: e.target.value,
                  }))
                }
                placeholder="Instagram URL or @username"
                spellCheck={false}
                value={formData.instagram_url}
              />
              <Input
                aria-label="Threads"
                autoComplete="off"
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    threads_url: e.target.value,
                  }))
                }
                placeholder="Threads URL or @username"
                spellCheck={false}
                value={formData.threads_url}
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <Button onClick={() => onOpenChange(false)} variant="outline">
              Cancel
            </Button>
            <Button disabled={saving} onClick={handleSave}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
