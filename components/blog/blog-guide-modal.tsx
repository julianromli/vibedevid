"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";

const BLOG_GUIDE_STORAGE_KEY = "hide_blog_editor_guide";

function getStoredGuidePreference(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    return window.localStorage.getItem(BLOG_GUIDE_STORAGE_KEY);
  } catch {
    return null;
  }
}

function setStoredGuidePreference(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(BLOG_GUIDE_STORAGE_KEY, "true");
  } catch {
    // localStorage can be unavailable (privacy mode, quota); the guide will just show again.
  }
}

const TypingAnimation = () => (
  <div className="flex items-center justify-center py-6">
    <svg
      aria-hidden="true"
      className="text-primary"
      fill="none"
      height="120"
      viewBox="0 0 100 100"
      width="120"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect
        fill="var(--background)"
        height="80"
        rx="4"
        stroke="currentColor"
        strokeWidth="2"
        width="60"
        x="20"
        y="10"
      />
      {/* Header Image Placeholder */}
      <rect
        fill="currentColor"
        height="20"
        opacity="0.1"
        rx="2"
        width="50"
        x="25"
        y="15"
      />
      {/* Lines */}
      <line
        stroke="currentColor"
        strokeDasharray="40"
        strokeDashoffset="40"
        strokeLinecap="round"
        strokeWidth="2"
        x1="30"
        x2="70"
        y1="45"
        y2="45"
      >
        <animate
          attributeName="stroke-dashoffset"
          begin="0s"
          dur="3s"
          keyTimes="0;0.1;0.9;1"
          repeatCount="indefinite"
          values="40;0;0;40"
        />
      </line>
      <line
        stroke="currentColor"
        strokeDasharray="35"
        strokeDashoffset="35"
        strokeLinecap="round"
        strokeWidth="2"
        x1="30"
        x2="65"
        y1="55"
        y2="55"
      >
        <animate
          attributeName="stroke-dashoffset"
          begin="0.3s"
          dur="3s"
          keyTimes="0;0.1;0.9;1"
          repeatCount="indefinite"
          values="35;0;0;35"
        />
      </line>
      <line
        stroke="currentColor"
        strokeDasharray="40"
        strokeDashoffset="40"
        strokeLinecap="round"
        strokeWidth="2"
        x1="30"
        x2="70"
        y1="65"
        y2="65"
      >
        <animate
          attributeName="stroke-dashoffset"
          begin="0.6s"
          dur="3s"
          keyTimes="0;0.1;0.9;1"
          repeatCount="indefinite"
          values="40;0;0;40"
        />
      </line>
      <line
        stroke="currentColor"
        strokeDasharray="20"
        strokeDashoffset="20"
        strokeLinecap="round"
        strokeWidth="2"
        x1="30"
        x2="50"
        y1="75"
        y2="75"
      >
        <animate
          attributeName="stroke-dashoffset"
          begin="0.9s"
          dur="3s"
          keyTimes="0;0.1;0.9;1"
          repeatCount="indefinite"
          values="20;0;0;20"
        />
      </line>

      {/* Cursor */}
      <line
        stroke="currentColor"
        strokeLinecap="round"
        strokeWidth="3"
        x1="55"
        x2="55"
        y1="75"
        y2="75"
      >
        <animate
          attributeName="opacity"
          dur="1s"
          repeatCount="indefinite"
          values="0;1;0"
        />
        <animate
          attributeName="x1"
          begin="0.9s"
          dur="3s"
          repeatCount="indefinite"
          values="30;55"
        />
        <animate
          attributeName="x2"
          begin="0.9s"
          dur="3s"
          repeatCount="indefinite"
          values="30;55"
        />
      </line>
    </svg>
  </div>
);

export function BlogGuideModal() {
  const [open, setOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);

  useEffect(() => {
    const hasSeenGuide = getStoredGuidePreference();
    if (!hasSeenGuide) {
      // Small delay to ensure UI is ready
      const timer = setTimeout(() => setOpen(true), 500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen && dontShowAgain) {
      setStoredGuidePreference();
    }
    setOpen(newOpen);
  };

  return (
    <Dialog onOpenChange={handleOpenChange} open={open}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Welcome to the Editor</DialogTitle>
          <DialogDescription>
            Here's a quick guide on how to create amazing posts.
          </DialogDescription>
        </DialogHeader>

        <TypingAnimation />

        <div className="space-y-4 text-sm">
          <div className="grid gap-2">
            <h4 className="leading-none font-medium">✨ Rich Text Editing</h4>
            <p className="text-muted-foreground">
              Type{" "}
              <kbd className="bg-muted text-muted-foreground pointer-events-none inline-flex h-5 items-center gap-1 rounded border px-1.5 font-mono text-[10px] font-medium opacity-100 select-none">
                /
              </kbd>{" "}
              to open the command menu. You can add headings, lists, quotes,
              code blocks, and more.
            </p>
          </div>

          <div className="grid gap-2">
            <h4 className="leading-none font-medium">🖼️ Adding Media</h4>
            <p className="text-muted-foreground">
              Drag and drop images directly into the editor, or use the command
              menu to upload. Don't forget to set a cover image for your post!
            </p>
          </div>

          <div className="grid gap-2">
            <h4 className="leading-none font-medium">🏷️ Tags & Categories</h4>
            <p className="text-muted-foreground">
              Add relevant tags to help people find your content.
            </p>
          </div>
        </div>

        <DialogFooter className="flex-row items-center justify-between gap-4 pt-4 sm:justify-between">
          <div className="flex items-center space-x-2">
            <Checkbox
              checked={dontShowAgain}
              id="dont-show"
              onCheckedChange={(checked) =>
                setDontShowAgain(checked as boolean)
              }
            />
            <Label
              className="text-sm leading-none font-normal peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              htmlFor="dont-show"
            >
              Don't show again
            </Label>
          </div>
          <Button onClick={() => handleOpenChange(false)} type="button">
            Got it
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
