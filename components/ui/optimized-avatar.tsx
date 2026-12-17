"use client";

import { Image } from "@unpic/react";
import { useCallback, useState } from "react";
import { cn } from "@/lib/utils";

interface OptimizedAvatarProps {
  alt: string;
  className?: string;
  fallbackSrc?: string;
  isGuest?: boolean;
  showSkeleton?: boolean;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  src?: string | null;
}

const sizeClasses = {
  xs: "w-6 h-6",
  sm: "w-8 h-8",
  md: "w-10 h-10",
  lg: "w-12 h-12",
  xl: "w-16 h-16",
};

// Pixel dimensions matching `sizeClasses` (used for the underlying <Image>
// intrinsic size so @unpic does not cap the image below the wrapper size).
const sizePixels = {
  xs: 24,
  sm: 32,
  md: 40,
  lg: 48,
  xl: 64,
};

export function OptimizedAvatar({
  src,
  alt,
  size = "md",
  fallbackSrc = "/placeholder.svg",
  className,
  isGuest = false,
  showSkeleton = true,
}: OptimizedAvatarProps) {
  const [imageState, setImageState] = useState<"loading" | "loaded" | "error">(
    "loading"
  );
  const [imageSrc, setImageSrc] = useState<string | null>(src || null);

  // Handle image load success
  const handleLoad = useCallback(() => {
    setImageState("loaded");
  }, []);

  // Handle image load error with fallback chain
  const handleError = useCallback(() => {
    if (imageSrc === fallbackSrc) {
      // If fallback also fails, set to error state
      setImageState("error");
    } else {
      // Try fallback first
      setImageSrc(fallbackSrc);
    }
  }, [imageSrc, fallbackSrc]);

  // Determine final src
  const finalSrc = isGuest
    ? "/vibedev-guest-avatar.png"
    : imageSrc || fallbackSrc;

  const avatarClasses = cn(
    "rounded-full object-cover",
    "h-full w-full",
    "transition-all duration-300 ease-in-out",
    {
      "opacity-0": imageState === "loading" && showSkeleton,
      "opacity-100": imageState === "loaded" || !showSkeleton,
      "bg-muted animate-pulse": imageState === "loading" && showSkeleton,
    },
    className
  );

  return (
    <div
      className={cn("relative overflow-hidden rounded-full", sizeClasses[size])}
    >
      {/* Skeleton Loading State */}
      {imageState === "loading" && showSkeleton && (
        <div
          className={cn(
            "bg-muted absolute inset-0 animate-pulse rounded-full",
            "flex items-center justify-center"
          )}
        >
          <div className="bg-muted-foreground/20 h-1/2 w-1/2 rounded-full" />
        </div>
      )}

      {/* Actual Image */}
      <Image
        alt={alt}
        className={avatarClasses}
        decoding="async"
        height={sizePixels[size]}
        layout="constrained"
        loading="lazy"
        onError={handleError}
        onLoad={handleLoad}
        src={finalSrc}
        width={sizePixels[size]}
      />

      {/* Error State Fallback */}
      {imageState === "error" && (
        <div
          className={cn(
            "bg-muted absolute inset-0 rounded-full",
            "text-muted-foreground flex items-center justify-center"
          )}
        >
          <svg
            aria-hidden="true"
            className="h-1/2 w-1/2"
            fill="currentColor"
            viewBox="0 0 20 20"
          >
            <path
              clipRule="evenodd"
              d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z"
              fillRule="evenodd"
            />
          </svg>
        </div>
      )}
    </div>
  );
}
