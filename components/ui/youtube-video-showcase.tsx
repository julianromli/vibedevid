import { Image } from "@unpic/react";
import { Calendar, Code, Play, Users, Video } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ScaleIn,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion-wrapper";
import { cn } from "@/lib/utils";
import type { VibeVideo, VideoIconKey } from "@/types/homepage";

const applyThumbnailFallback = (target: HTMLImageElement) => {
  if (target.src.includes("vibedev-guest-avatar.png")) {
    target.src =
      "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZGVmcz48bGluZWFyR3JhZGllbnQgaWQ9ImEiIHgxPSIwJSIgeTE9IjAlIiB4Mj0iMTAwJSIgeTI9IjEwMCUiPjxzdG9wIG9mZnNldD0iMCUiIHN0b3AtY29sb3I9IiNmMzRjNWQiLz48c3RvcCBvZmZzZXQ9IjEwMCUiIHN0b3AtY29sb3I9IiNmNDY4MmYiLz48L2xpbmVhckdyYWRpZW50PjwvZGVmcz48cmVjdCB3aWR0aD0iNjQwIiBoZWlnaHQ9IjM2MCIgZmlsbD0idXJsKCNhKSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmaWxsPSJ3aGl0ZSIgZm9udC1mYW1pbHk9InNhbnMtc2VyaWYiIGZvbnQtc2l6ZT0iMjQiIHRleHQtYW5jaG9yPSJtaWRkbGUiIGR5PSIwLjNlbSI+VmlkZW8gVGh1bWJuYWlsPC90ZXh0Pjwvc3ZnPg==";
    return;
  }

  target.src = "/vibedev-guest-avatar.png";
};

function getVideoIcon(iconKey: VideoIconKey) {
  const iconProps = { size: 24, className: "text-white" };

  switch (iconKey) {
    case "play":
      return <Play {...iconProps} />;
    case "users":
      return <Users {...iconProps} />;
    case "video":
      return <Video {...iconProps} />;
    default:
      return <Code {...iconProps} />;
  }
}

function watchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

interface DesktopVideoOptionProps {
  formatDate: (dateString: string) => string;
  index: number;
  isActive: boolean;
  onVideoClick: (index: number) => void;
  video: VibeVideo;
  videoLabel: string;
  viewsLabel: string;
  watchLabel: string;
}

/** Text that slides in when its option becomes the active one. */
const ACTIVE_TEXT =
  "translate-x-6 opacity-0 transition-[opacity,translate] duration-700 ease-in-out group-data-[active=true]:translate-x-0 group-data-[active=true]:opacity-100";

function DesktopVideoInfoOverlay({
  video,
  isActive,
  formatDate,
  watchLabel,
  videoLabel,
  viewsLabel,
}: Omit<DesktopVideoOptionProps, "index" | "onVideoClick">) {
  return (
    <div className="pointer-events-none absolute right-0 bottom-0 left-0 z-20 flex h-full w-full flex-col justify-end p-4">
      <div className="mt-auto">
        <div className="mb-3 flex items-center gap-3">
          <div className="flex size-7.5 flex-shrink-0 items-center justify-center rounded-full border border-white/30 bg-black/90 shadow-lg backdrop-blur-sm lg:size-10 [&_svg]:size-3.75 lg:[&_svg]:size-6">
            {getVideoIcon(video.iconKey)}
          </div>

          <div className="relative flex-1 text-white">
            <div
              className={`line-clamp-2 text-sm font-bold [text-shadow:0_2px_8px_rgba(0,0,0,0.8),0_1px_4px_rgba(0,0,0,0.9)] md:text-base ${ACTIVE_TEXT}`}
            >
              {video.title}
            </div>
            <div
              className={`line-clamp-2 text-xs text-gray-200 [text-shadow:0_1px_6px_rgba(0,0,0,0.9),0_1px_3px_rgba(0,0,0,1)] md:text-sm ${ACTIVE_TEXT}`}
            >
              {video.description}
            </div>
            <div
              className={`mt-1 flex items-center gap-2 text-xs text-gray-300 [text-shadow:0_1px_4px_rgba(0,0,0,0.9),0_1px_2px_rgba(0,0,0,1)] ${ACTIVE_TEXT}`}
            >
              <span>{formatDate(video.publishedAt)}</span>
              {video.viewCount ? (
                <>
                  <span>•</span>
                  <span>
                    {video.viewCount} {viewsLabel}
                  </span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {isActive ? (
          <a
            className="pointer-events-auto relative z-30 inline-flex min-h-[36px] touch-manipulation items-center gap-1 rounded-full bg-red-600 px-3 py-2 text-xs font-medium text-white transition-colors duration-200 hover:bg-red-700 sm:min-h-[40px] sm:gap-2 sm:px-4 sm:py-2 sm:text-sm"
            href={watchUrl(video.videoId)}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Play className="h-3 w-3 sm:h-4 sm:w-4" />
            <span className="xs:inline hidden sm:inline">{watchLabel}</span>{" "}
            {videoLabel}
          </a>
        ) : null}
      </div>
    </div>
  );
}

function DesktopVideoOption({
  video,
  index,
  isActive,
  onVideoClick,
  formatDate,
  watchLabel,
  videoLabel,
  viewsLabel,
}: DesktopVideoOptionProps) {
  return (
    // Only flex-grow transitions: the growing option is the effect.
    <article
      className={cn(
        "group bg-muted relative h-full min-w-[60px] cursor-pointer overflow-hidden rounded-xl border-2 transition-[flex-grow] duration-700 ease-in-out",
        isActive
          ? "border-primary z-10 flex-[7_1_0%] shadow-2xl"
          : "border-border z-[1] flex-1 shadow-lg"
      )}
      data-active={isActive}
    >
      <button
        aria-label={video.title}
        className="absolute inset-0 z-10"
        onClick={() => onVideoClick(index)}
        type="button"
      />

      <div className="absolute inset-0 h-full w-full">
        <Image
          alt={video.title}
          className={`h-full w-full rounded-xl object-cover transition-transform duration-700 ease-in-out ${isActive ? "scale-100" : "scale-105"}`}
          layout="fullWidth"
          loading="lazy"
          onError={(e) => {
            applyThumbnailFallback(e.currentTarget as HTMLImageElement);
          }}
          src={video.thumbnail}
        />
      </div>

      <div
        className={cn(
          "pointer-events-none absolute right-0 bottom-0 left-0 h-40 transition-transform duration-700 ease-in-out",
          isActive
            ? "translate-y-0 bg-[linear-gradient(to_top,rgba(0,0,0,0.95),rgba(0,0,0,0.75),rgba(0,0,0,0.3),transparent)]"
            : "translate-y-15 bg-[linear-gradient(to_top,rgba(0,0,0,0.8),rgba(0,0,0,0.2),transparent)]"
        )}
      />

      {!isActive && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/20 bg-black/80 shadow-lg backdrop-blur-sm sm:h-14 sm:w-14">
            <Play className="ml-1 h-6 w-6 text-white sm:h-7 sm:w-7" />
          </div>
        </div>
      )}

      <DesktopVideoInfoOverlay
        formatDate={formatDate}
        isActive={isActive}
        video={video}
        videoLabel={videoLabel}
        viewsLabel={viewsLabel}
        watchLabel={watchLabel}
      />
    </article>
  );
}

interface YouTubeVideoShowcaseProps {
  vibeVideos: VibeVideo[];
}

export function YouTubeVideoShowcase({
  vibeVideos,
}: YouTubeVideoShowcaseProps) {
  const { t, i18n } = useTranslation("youtubeShowcase");
  const [activeIndex, setActiveIndex] = useState(0);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(i18n.language, {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  if (vibeVideos.length === 0) {
    return null;
  }

  return (
    <div className="text-foreground w-full font-sans">
      {/* Header Section */}
      <ScrollReveal className="mx-auto mb-12 w-full max-w-5xl px-4 text-center sm:px-6">
        <h2 className="text-foreground mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
          {t("title")}
        </h2>
        <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-xl">
          {t("description")}
        </p>
      </ScrollReveal>

      {/* Mobile: vertical list */}
      <StaggerContainer className="mx-auto flex w-full max-w-5xl flex-col gap-3 px-2 md:hidden">
        {vibeVideos.map((video) => (
          <StaggerItem key={video.id ?? video.videoId}>
            <article className="bg-card border-border/60 relative overflow-hidden rounded-xl border shadow-sm">
              <div className="aspect-video">
                <Image
                  alt={video.title}
                  className="h-full w-full object-cover"
                  layout="fullWidth"
                  loading="lazy"
                  onError={(e) => {
                    applyThumbnailFallback(e.currentTarget as HTMLImageElement);
                  }}
                  src={video.thumbnail}
                />
              </div>

              <div className="p-4">
                <h3 className="line-clamp-2 text-base font-semibold">
                  {video.title}
                </h3>
                <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                  {video.description}
                </p>
                <div className="text-muted-foreground mt-2 flex items-center gap-2 text-xs">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{formatDate(video.publishedAt)}</span>
                  {video.viewCount ? (
                    <>
                      <span>•</span>
                      <span>
                        {video.viewCount} {t("views")}
                      </span>
                    </>
                  ) : null}
                </div>
                <a
                  className="mt-3 inline-flex min-h-[40px] touch-manipulation items-center gap-2 rounded-full bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors duration-200 hover:bg-red-700"
                  href={watchUrl(video.videoId)}
                  rel="noopener noreferrer"
                  target="_blank"
                >
                  <Play className="h-4 w-4" />
                  {t("watch")} {t("videoLabel")}
                </a>
              </div>
            </article>
          </StaggerItem>
        ))}
      </StaggerContainer>

      {/* Desktop/Tablet: horizontal interactive showcase */}
      <ScaleIn className="hidden md:block">
        <div className="relative mx-auto flex aspect-[2.8/1] w-full max-w-6xl min-w-[300px] gap-0.5 overflow-hidden rounded-xl px-0 lg:aspect-[5/2] lg:gap-1">
          {vibeVideos.map((video, index) => (
            <DesktopVideoOption
              formatDate={formatDate}
              index={index}
              isActive={index === activeIndex}
              key={video.id ?? video.videoId}
              onVideoClick={setActiveIndex}
              video={video}
              videoLabel={t("videoLabel")}
              viewsLabel={t("views")}
              watchLabel={t("watch")}
            />
          ))}
        </div>
      </ScaleIn>

      {/* View All Videos Link */}
      <ScrollReveal className="mt-8 text-center">
        <a
          className="text-primary hover:text-primary/80 inline-flex items-center gap-2 font-medium transition-colors duration-200"
          href="https://youtube.com/@vibecoding"
          rel="noopener noreferrer"
          target="_blank"
        >
          {t("viewAll")}
          <svg
            aria-hidden="true"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
            />
          </svg>
        </a>
      </ScrollReveal>
    </div>
  );
}
