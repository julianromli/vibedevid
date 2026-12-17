"use client";

import {
  IconBrandGithub,
  IconBrandInstagram,
  IconBrandThreads,
  IconBrandX,
  IconWorld,
} from "@tabler/icons-react";
import { Calendar, Edit, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { UserAvatar } from "@/components/ui/user-avatar";
import { UserDisplayName } from "@/components/ui/user-display-name";

interface ProfileHeaderUser {
  avatar?: string | null;
  avatar_url?: string | null;
  bio?: string | null;
  display_name?: string | null;
  github_url?: string | null;
  id?: string;
  instagram_url?: string | null;
  joined_at: string | number | Date;
  location?: string | null;
  name?: string | null;
  role?: number | null;
  threads_url?: string | null;
  twitter_url?: string | null;
  username?: string | null;
  website?: string | null;
  x_url?: string | null;
}

interface ProfileHeaderProps {
  isOwner: boolean;
  onEdit: () => void;
  user: ProfileHeaderUser | null;
}

export function ProfileHeader({ user, isOwner, onEdit }: ProfileHeaderProps) {
  if (!user) {
    return null;
  }

  const socialLinks = [
    { label: "Website", href: user.website, Icon: IconWorld },
    { label: "GitHub", href: user.github_url, Icon: IconBrandGithub },
    { label: "X", href: user.x_url || user.twitter_url, Icon: IconBrandX },
    { label: "Instagram", href: user.instagram_url, Icon: IconBrandInstagram },
    { label: "Threads", href: user.threads_url, Icon: IconBrandThreads },
  ].flatMap((link) => (link.href ? [{ ...link, href: link.href }] : []));
  const displayName = user.display_name || user.username || "User";
  const avatarUser = {
    id: user.id,
    username: user.username || undefined,
    display_name: user.display_name || undefined,
    name: user.name || undefined,
    avatar_url: user.avatar_url || undefined,
    avatar: user.avatar || undefined,
  };

  return (
    <div className="bg-card border-border mb-6 rounded-xl border p-6 sm:p-8">
      <div className="flex flex-col gap-6 md:flex-row">
        <div className="flex flex-col items-center gap-4 md:items-start">
          <UserAvatar
            className="border-background h-32 w-32 border-4 shadow-xl"
            size="xl"
            user={avatarUser}
          />
          {isOwner ? (
            <Button
              className="w-full md:w-auto"
              onClick={onEdit}
              size="sm"
              variant="outline"
            >
              <Edit className="mr-2 h-4 w-4" />
              Edit Profile
            </Button>
          ) : null}
        </div>

        <div className="flex-1 text-center md:text-left">
          <div className="mb-2">
            <h1 className="text-3xl leading-tight font-bold">
              <UserDisplayName name={displayName} role={user.role} />
            </h1>
            <p className="text-muted-foreground text-lg font-medium">
              @{user.username}
            </p>
          </div>

          <p className="text-foreground/90 mb-6 max-w-2xl text-base leading-relaxed">
            {user.bio || "No bio available"}
          </p>

          <div className="text-muted-foreground mb-6 flex flex-wrap justify-center gap-x-6 gap-y-2 text-sm md:justify-start">
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>{user.location || "Location not specified"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 shrink-0" />
              <span>
                Joined{" "}
                {new Date(user.joined_at).toLocaleDateString("en-US", {
                  month: "long",
                  year: "numeric",
                })}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap justify-center gap-3 md:justify-start">
            {socialLinks.map(({ label, href, Icon }) => (
              <Button
                asChild
                className="h-9 w-9"
                key={label}
                size="icon"
                variant="outline"
              >
                <a
                  aria-label={label}
                  href={href}
                  rel="noopener noreferrer"
                  target="_blank"
                  title={label}
                >
                  <Icon className="h-4 w-4" />
                </a>
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
