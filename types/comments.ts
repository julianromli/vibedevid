/**
 * Unified type definitions for Comments system
 * Used by both Blog and Project comments
 *
 * @fileoverview Centralized comments types - DO NOT create separate types for Blog/Project
 *
 * Usage:
 * - Component: import { CommentSectionProps } from '@/types/comments'
 * - Server Actions: import { CreateCommentInput, GetCommentsResult } from '@/types/comments'
 *
 * Related files:
 * - Component: components/ui/comment-section.tsx
 * - Actions: lib/actions/comments.ts
 */

/**
 * Comment author information
 */
export interface CommentAuthor {
  avatarUrl: string | null;
  displayName: string;
  id: string;
  role: number | null;
}

/**
 * Unified Comment type for display
 */
export interface Comment {
  author: CommentAuthor | null;
  content: string;
  createdAt: string;
  id: string;
  isGuest: boolean;
}

/**
 * Entity type for comments (blog post or project)
 */
export type CommentEntityType = "post" | "project";

/**
 * Props for unified CommentSection component
 */
export interface CommentSectionProps {
  /** Allow guest comments (default: false) */
  allowGuest?: boolean;
  /** Current user info (optional) */
  currentUser?: {
    id: string;
    name: string;
    avatar?: string;
  } | null;
  /** Entity ID (post_id or project_id) */
  entityId: string;
  /** Entity type: 'post' for blog, 'project' for projects */
  entityType: CommentEntityType;
  /** Pre-fetched comments from server */
  initialComments: Comment[];
  /** Whether user is logged in */
  isLoggedIn: boolean;
}

/**
 * Input for creating a comment
 */
export interface CreateCommentInput {
  content: string;
  entityId: string;
  entityType: CommentEntityType;
  guestName?: string;
}

/**
 * Result from comment operations
 */
export interface CommentResult {
  error?: string;
  success: boolean;
}

/**
 * Result from fetching comments
 */
export interface GetCommentsResult {
  comments: Comment[];
  error?: string;
}
