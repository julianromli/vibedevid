import type { AIEvent } from "@/types/events";

export interface UserProfileDto {
  avatarUrl: string | null;
  bio: string | null;
  displayName: string;
  githubUrl: string | null;
  id: string;
  instagramUrl: string | null;
  isSuspended: boolean;
  joinedAt: string | null;
  location: string | null;
  role: number;
  threadsUrl: string | null;
  twitterUrl: string | null;
  updatedAt: string | null;
  username: string;
  website: string | null;
  xUrl: string | null;
}

export interface ProjectDto {
  authorId: string;
  category: string;
  createdAt: string | null;
  description: string | null;
  faviconUrl: string | null;
  featured: boolean;
  id: number;
  imageKeys: string[] | null;
  imageUrl: string | null;
  imageUrls: string[] | null;
  slug: string;
  tagline: string | null;
  tags: string[];
  title: string;
  updatedAt: string | null;
  websiteUrl: string | null;
}

export interface PostDto {
  authorId: string;
  content: unknown;
  coverImage: string | null;
  createdAt: string | null;
  excerpt: string | null;
  featured: boolean | null;
  id: string;
  publishedAt: string | null;
  readTimeMinutes: number | null;
  slug: string;
  status: string;
  title: string;
  updatedAt: string | null;
  viewCount: number | null;
}

export interface CategoryDto {
  color: string | null;
  createdAt: string | null;
  description: string | null;
  displayName: string;
  icon: string | null;
  id: string;
  isActive: boolean | null;
  name: string;
  sortOrder: number | null;
  updatedAt: string | null;
}

export type EventDto = AIEvent & {
  approved: boolean;
  submittedBy: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};
