import { Loader2, Upload } from "lucide-react";
import type { FormEvent } from "react";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { AvatarUploader } from "@/components/ui/avatar-uploader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { uploadErrorMessage } from "@/lib/upload-error";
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
  const { t } = useTranslation("common");
  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit Profile</DialogTitle>
          <DialogDescription className="sr-only">
            {t("editProfileDescription")}
          </DialogDescription>
        </DialogHeader>
        {/* Radix unmounts the content on close, so every open starts from the latest defaults. */}
        <ProfileEditForm
          defaultValues={defaultValues}
          onCancel={() => onOpenChange(false)}
          onSave={onSave}
          saving={saving}
        />
      </DialogContent>
    </Dialog>
  );
}

const formString = (form: FormData, key: keyof ProfileEditFormData) =>
  String(form.get(key) ?? "");

function ProfileEditForm({
  defaultValues,
  onCancel,
  onSave,
  saving,
}: Pick<ProfileEditDialogProps, "defaultValues" | "onSave"> & {
  onCancel: () => void;
  saving: boolean;
}) {
  const originalUsername = defaultValues?.username || "";
  // Controlled: the uploader writes the avatar, and the username is
  // lowercased and re-checked as the user types.
  const [avatar, setAvatar] = useState(defaultValues?.avatar || "");
  const [username, setUsername] = useState(originalUsername);
  const [usernameError, setUsernameError] = useState<string | null>(null);
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const usernameRef = useRef<HTMLInputElement>(null);

  const { startUpload, isUploading } = useUploadThing("avatarUploader", {
    onUploadError: (error) => {
      toast.error(uploadErrorMessage(error));
    },
  });

  const handleAvatarUpload = async (
    file: File
  ): Promise<{ success: boolean }> => {
    const res = await startUpload([file]);
    const url = res?.[0]?.ufsUrl ?? res?.[0]?.url;
    if (!url) {
      return { success: false };
    }
    setAvatar(url);
    toast.success("Avatar uploaded");
    return { success: true };
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const error = usernameErrorMessage(username, originalUsername);
    setUsernameError(error);
    if (error) {
      usernameRef.current?.focus();
      return;
    }

    const form = new FormData(event.currentTarget);
    await onSave({
      displayName: formString(form, "displayName"),
      username,
      bio: formString(form, "bio"),
      location: formString(form, "location"),
      website: formString(form, "website"),
      github_url: formString(form, "github_url"),
      x_url: formString(form, "x_url"),
      instagram_url: formString(form, "instagram_url"),
      threads_url: formString(form, "threads_url"),
      avatar_url: avatar,
    });
  };

  return (
    <form className="space-y-6" onSubmit={handleSubmit}>
      <div className="flex items-center gap-4">
        <AvatarUploader
          onOpenChange={setUploaderOpen}
          onUpload={handleAvatarUpload}
          open={uploaderOpen}
        >
          <Avatar className="border-border h-20 w-20 cursor-pointer rounded-xl border shadow transition-opacity hover:opacity-80">
            <AvatarImage
              className="object-cover"
              src={avatar || "/placeholder.svg"}
            />
            <AvatarFallback className="bg-muted">
              {defaultValues?.name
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
              disabled={isUploading}
              onClick={() => setUploaderOpen(true)}
              size="sm"
              type="button"
              variant="outline"
            >
              {isUploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Upload className="h-4 w-4" />
              )}
              <span>Upload</span>
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            Upload an image, or paste a URL below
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
            onChange={(e) => setAvatar(e.target.value)}
            placeholder="https://example.com/avatar.png"
            value={avatar}
          />
        </div>
      </div>

      <div className="grid gap-4">
        <div>
          <Label className="text-foreground text-sm" htmlFor="name">
            Full Name
          </Label>
          <Input
            defaultValue={defaultValues?.name}
            id="name"
            name="displayName"
            placeholder="John Doe"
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
              const next = e.target.value.toLowerCase();
              setUsername(next);
              if (usernameError) {
                setUsernameError(usernameErrorMessage(next, originalUsername));
              }
            }}
            placeholder="username"
            ref={usernameRef}
            spellCheck={false}
            value={username}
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
            defaultValue={defaultValues?.location}
            id="location"
            name="location"
            placeholder="City, Country"
          />
        </div>
      </div>

      <div className="grid gap-2">
        <Label className="text-foreground text-sm" htmlFor="bio">
          Bio
        </Label>
        <Textarea
          defaultValue={defaultValues?.bio}
          id="bio"
          name="bio"
          placeholder="A short description about you..."
          rows={3}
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
            defaultValue={defaultValues?.website}
            name="website"
            placeholder="Website or domain"
            spellCheck={false}
          />
          <Input
            aria-label="GitHub"
            autoComplete="off"
            defaultValue={defaultValues?.github_url}
            name="github_url"
            placeholder="GitHub URL or @username"
            spellCheck={false}
          />
          <Input
            aria-label="X"
            autoComplete="off"
            defaultValue={defaultValues?.x_url || defaultValues?.twitter_url}
            name="x_url"
            placeholder="X URL or @username"
            spellCheck={false}
          />
          <Input
            aria-label="Instagram"
            autoComplete="off"
            defaultValue={defaultValues?.instagram_url}
            name="instagram_url"
            placeholder="Instagram URL or @username"
            spellCheck={false}
          />
          <Input
            aria-label="Threads"
            autoComplete="off"
            defaultValue={defaultValues?.threads_url}
            name="threads_url"
            placeholder="Threads URL or @username"
            spellCheck={false}
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-4">
        <Button onClick={onCancel} type="button" variant="outline">
          Cancel
        </Button>
        <Button disabled={saving} type="submit">
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
