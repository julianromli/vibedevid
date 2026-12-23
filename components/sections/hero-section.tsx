/**
 * Hero Section Component
 * Homepage hero with animated title, CTA buttons, and a Claude Code terminal session
 */

import { Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import { Fragment, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { ClaudeSession } from "@/components/brainless/blocks/claude-session";
import { AnimatedGradientText } from "@/components/ui/animated-gradient-text";
import { Button } from "@/components/ui/button";
import { DigitalWater } from "@/components/ui/digital-water";
import { useLocale } from "@/hooks/use-locale";
import { JOIN_COMMUNITY_URL } from "@/lib/seo/site-url";
import { cn } from "@/lib/utils";

const HERO_WORD_STAGGER_S = 0.06;
const HERO_MAX_STAGGER_S = 0.42;
const HERO_SUBTITLE_DELAY_S = 0.3;

// CSS entrance: plays at first paint without JS, so the server HTML is never
// stuck hidden. Reduced motion shows everything at once.
const HERO_ENTER =
  "animate-in fade-in fill-mode-backwards duration-500 ease-[cubic-bezier(0.2,0,0,1)] motion-reduce:animate-none";
const WORD_ENTER = `${HERO_ENTER} slide-in-from-bottom-8 blur-in-4`;

function delayStyle(seconds: number): CSSProperties {
  return { animationDelay: `${seconds}s` };
}

interface HeroSectionProps {
  handleViewShowcase: () => void;
  joinHref: string;
}

interface AnimatedWordItem {
  index: number;
  key: string;
  word: string;
}

function buildAnimatedWordItems(
  words: string[],
  prefix: string
): AnimatedWordItem[] {
  const counts = new Map<string, number>();

  return words.map((word, index) => {
    const count = (counts.get(word) ?? 0) + 1;
    counts.set(word, count);

    return {
      key: `${prefix}-${word}-${count}`,
      word,
      index,
    };
  });
}

function getWordAnimationDelay(index: number): number {
  return Math.min(index * HERO_WORD_STAGGER_S, HERO_MAX_STAGGER_S);
}

export function HeroSection({
  joinHref,
  handleViewShowcase,
}: HeroSectionProps) {
  const { t } = useTranslation("hero");
  const locale = useLocale();

  // On mobile the Indonesian heading reads best as three balanced lines:
  // "Komunitas" / "Vibe Coding No. 1" / "di Indonesia". This regroups words
  // across the desktop line break, so it needs explicit mobile-only breaks.
  const useIdMobileLayout = locale === "id";

  const titleLine1Text = t("titleLine1");
  const titleLine2Text = t("titleLine2");
  const titleLine1 = useMemo(() => titleLine1Text.split(" "), [titleLine1Text]);
  const titleLine2 = useMemo(() => titleLine2Text.split(" "), [titleLine2Text]);
  const titleLine1Items = useMemo(
    () => buildAnimatedWordItems(titleLine1, "line1"),
    [titleLine1]
  );
  const titleLine2Items = useMemo(
    () => buildAnimatedWordItems(titleLine2, "line2"),
    [titleLine2]
  );
  const totalWords = titleLine1.length + titleLine2.length;
  const subtitleDelay =
    Math.min(
      Math.max(totalWords - 1, 0) * HERO_WORD_STAGGER_S,
      HERO_MAX_STAGGER_S
    ) + HERO_SUBTITLE_DELAY_S;

  return (
    <section className="bg-grid-pattern relative mt-0 py-16 sm:py-20 lg:py-28">
      <DigitalWater className="absolute inset-0" />
      <div className="from-background/80 via-background/60 to-background/80 absolute inset-0 bg-gradient-to-b" />
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="space-y-10 sm:space-y-12">
          <div className="space-y-6 text-center sm:space-y-8">
            <a
              className="inline-block cursor-pointer transition-transform duration-200 hover:scale-105"
              href={JOIN_COMMUNITY_URL}
              rel="noopener noreferrer"
              target="_blank"
            >
              <AnimatedGradientText className="transition-all duration-300 hover:shadow-[inset_0_-5px_10px_color-mix(in_oklch,var(--foreground)_15%,transparent)]">
                <span
                  className={cn(
                    "animate-gradient from-foreground via-foreground/70 to-foreground dark:from-primary dark:via-primary/80 dark:to-primary inline bg-[length:var(--bg-size)_100%] bg-gradient-to-r bg-clip-text text-transparent"
                  )}
                >
                  {t("announcement")}
                </span>
                <span className="text-primary ml-2 font-semibold">
                  {t("readLatest")}
                </span>
              </AnimatedGradientText>
            </a>

            <h1 className="text-foreground text-4xl leading-[1.08] font-bold tracking-tight sm:text-5xl sm:leading-[1.05] md:text-6xl lg:text-7xl">
              {titleLine1Items.map((item, index) => (
                <Fragment key={item.key}>
                  <span
                    className={cn("mr-2 inline-block sm:mr-3", WORD_ENTER)}
                    style={delayStyle(getWordAnimationDelay(item.index))}
                  >
                    {item.word}
                  </span>
                  {useIdMobileLayout && index === 0 && (
                    <br aria-hidden="true" className="sm:hidden" />
                  )}
                </Fragment>
              ))}
              <br
                aria-hidden="true"
                className={cn(useIdMobileLayout && "hidden sm:block")}
              />
              {titleLine2Items.map((item, index) => (
                <Fragment key={item.key}>
                  <span
                    className={cn("mr-2 inline-block sm:mr-3", WORD_ENTER)}
                    style={delayStyle(
                      getWordAnimationDelay(item.index + titleLine1.length)
                    )}
                  >
                    {item.word}
                  </span>
                  {useIdMobileLayout && index === 1 && (
                    <br aria-hidden="true" className="sm:hidden" />
                  )}
                </Fragment>
              ))}
            </h1>

            <p
              className={cn(
                "text-muted-foreground mx-auto max-w-2xl text-center text-lg leading-relaxed md:text-xl",
                WORD_ENTER
              )}
              style={delayStyle(subtitleDelay)}
            >
              {t("subtitle")}
            </p>

            <div
              className={cn(
                "flex flex-col justify-center gap-4 sm:flex-row sm:justify-center",
                WORD_ENTER
              )}
              style={delayStyle(subtitleDelay + 0.12)}
            >
              <Button
                asChild
                className="bg-primary text-primary-foreground hover:bg-primary/90 active:scale-[0.98]"
                size="lg"
              >
                <Link rel="noopener noreferrer" target="_blank" to={joinHref}>
                  <ArrowRight className="h-4 w-4" />
                  {t("joinCommunity")}
                </Link>
              </Button>
              <Button
                className="active:scale-[0.98]"
                onClick={handleViewShowcase}
                size="lg"
                variant="outline"
              >
                {t("ourShowcase")}
              </Button>
            </div>
          </div>

          <div
            className={cn(
              "relative mx-auto max-w-4xl",
              HERO_ENTER,
              "zoom-in-97 slide-in-from-bottom-6 duration-600"
            )}
            style={delayStyle(subtitleDelay + 0.2)}
          >
            <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0d0d0f] text-left shadow-[0_40px_120px_-30px_rgba(0,0,0,0.7)]">
              <div className="flex items-center border-b border-white/5 px-3 py-3 sm:px-4">
                <div aria-hidden className="flex gap-2">
                  <i className="size-3 rounded-full bg-[#ff5f57]" />
                  <i className="size-3 rounded-full bg-[#febc2e]" />
                  <i className="size-3 rounded-full bg-[#28c840]" />
                </div>
              </div>
              <div className="min-w-0 px-3 py-4 sm:px-5 sm:py-5">
                <ClaudeSession />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
