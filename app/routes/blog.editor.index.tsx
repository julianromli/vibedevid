import { createFileRoute } from "@tanstack/react-router";
import BlogEditorClient from "@/app/blog/editor/blog-editor-client";

// Auth gate and head live in the parent layout, blog.editor.tsx.
export const Route = createFileRoute("/blog/editor/")({
  component: BlogEditorClient,
});
