/**
 * Type definitions for Homepage components
 */

export interface User {
  avatar?: string;
  avatar_url?: string;
  displayName?: string;
  email: string;
  id?: string;
  name: string;
  role?: number | null;
  username?: string;
}

export interface Project {
  author: {
    name: string;
    username: string;
    avatar: string;
    role?: number | null;
  };
  category: string;
  createdAt: string;
  description?: string;
  id: string | number;
  image: string | null;
  likes: number;
  slug: string;
  title: string;
  url?: string;
  views: number;
}

export type VideoIconKey = "play" | "users" | "code" | "video";

export interface VibeVideo {
  description: string;
  iconKey: VideoIconKey;
  id?: string;
  position?: number;
  publishedAt: string;
  thumbnail: string;
  title: string;
  videoId: string;
  viewCount?: string;
}

export interface Testimonial {
  id?: string;
  image: string;
  name: string;
  role: string;
  text: string;
}

export interface Framework {
  designation: string;
  id: number;
  image: string;
  name: string;
}

export interface FAQ {
  answer: string;
  question: string;
}

export interface AuthState {
  authReady: boolean;
  isLoggedIn: boolean;
  loading: boolean;
  user: User | null;
}

export interface ProjectFilters {
  filterOptions: string[];
  selectedFilter: string;
  selectedTrending: string;
  visibleProjects: number;
}

export interface ProjectFilterOption {
  label: string;
  value: string;
}

export type SortBy = "trending" | "top" | "newest";
