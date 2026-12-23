import { Image } from "@unpic/react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { KeyboardEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface ProjectImageCarouselProps {
  alt: string;
  className?: string;
  images: string[];
}

export function ProjectImageCarousel({
  images,
  alt,
  className,
}: ProjectImageCarouselProps) {
  const [selectedIndex, setSelectedIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div
        className={cn(
          "bg-muted relative aspect-video overflow-hidden rounded-xl",
          className
        )}
      >
        <div className="text-muted-foreground flex h-full w-full items-center justify-center text-sm">
          No images
        </div>
      </div>
    );
  }

  // The image list can shrink (owner edits); clamp instead of syncing state.
  const currentIndex = Math.min(selectedIndex, images.length - 1);
  const showNavigation = images.length > 1;
  const goToPrevious = () =>
    setSelectedIndex((currentIndex - 1 + images.length) % images.length);
  const goToNext = () => setSelectedIndex((currentIndex + 1) % images.length);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goToPrevious();
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      goToNext();
    }
  };

  return (
    // biome-ignore lint/a11y/noNoninteractiveElementInteractions: a focusable carousel region; arrow keys switch images (APG carousel pattern)
    <section
      aria-label={alt}
      aria-roledescription="carousel"
      className={cn(
        "bg-muted focus-visible:ring-ring relative aspect-video overflow-hidden rounded-xl focus-visible:ring-2 focus-visible:outline-none",
        className
      )}
      onKeyDown={showNavigation ? handleKeyDown : undefined}
      tabIndex={showNavigation ? 0 : undefined}
    >
      {/* All images stay mounted and crossfade, so switching never shows a blank frame. */}
      {images.map((imageUrl, index) => (
        <Image
          alt={`${alt} - Image ${index + 1} of ${images.length}`}
          aria-hidden={index !== currentIndex}
          className={cn(
            "absolute inset-0 h-full w-full object-contain transition-opacity duration-200 ease-out motion-reduce:transition-none",
            index === currentIndex ? "opacity-100" : "opacity-0"
          )}
          height={900}
          key={imageUrl}
          loading={index === 0 ? "eager" : "lazy"}
          src={imageUrl}
          width={1600}
        />
      ))}

      {showNavigation && (
        <>
          <Button
            aria-label="Previous image"
            className="absolute top-1/2 left-2 h-8 w-8 -translate-y-1/2 rounded-full opacity-80 transition-opacity hover:opacity-100 motion-reduce:transition-none"
            onClick={goToPrevious}
            size="icon"
            variant="secondary"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Button
            aria-label="Next image"
            className="absolute top-1/2 right-2 h-8 w-8 -translate-y-1/2 rounded-full opacity-80 transition-opacity hover:opacity-100 motion-reduce:transition-none"
            onClick={goToNext}
            size="icon"
            variant="secondary"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-2">
            <span className="rounded-full bg-black/60 px-2 py-1 text-xs text-white">
              {currentIndex + 1} / {images.length}
            </span>
          </div>

          <div className="absolute right-3 bottom-3 flex items-center gap-1.5">
            {images.map((imageUrl, index) => (
              <button
                aria-current={index === currentIndex ? "true" : undefined}
                aria-label={`Show image ${index + 1} of ${images.length}`}
                className={cn(
                  "h-2 w-2 origin-center rounded-full transition-[background-color,opacity,transform] duration-150 ease-out motion-reduce:transition-none",
                  index === currentIndex
                    ? "scale-x-150 bg-white"
                    : "bg-white/50 hover:bg-white/75"
                )}
                key={imageUrl}
                onClick={() => setSelectedIndex(index)}
                type="button"
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
