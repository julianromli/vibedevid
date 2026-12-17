import { lazy, Suspense } from "react";
import { FAQSection } from "@/components/sections/faq-section";
import { HeroSection } from "@/components/sections/hero-section";
import { HomeStructuredData } from "@/components/sections/home-structured-data";
import { ProjectShowcase } from "@/components/sections/project-showcase";
import { ProjectShowcaseProvider } from "@/components/sections/project-showcase/project-showcase-context";
import { ErrorBoundary } from "@/components/ui/error-boundary";
import { Footer } from "@/components/ui/footer";
import { Navbar } from "@/components/ui/navbar";
import { JOIN_COMMUNITY_URL } from "@/lib/seo/site-url";
import type {
  Project,
  ProjectFilterOption,
  SortBy,
  Testimonial,
  User,
  VibeVideo,
} from "@/types/homepage";

// Below-the-fold sections are code-split so their JS does not block initial
// hydration/interactivity. This is the main lever for reducing Total Blocking
// Time on the homepage (Lighthouse `bootup-time` / `mainthread-work-breakdown`).
const YouTubeVideoShowcase = lazy(() =>
  import("@/components/ui/youtube-video-showcase").then((m) => ({
    default: m.YouTubeVideoShowcase,
  }))
);
const CommunityFeaturesSection = lazy(() => import("@/components/features-8"));
const AIToolsSection = lazy(() =>
  import("@/components/sections/ai-tools-section").then((m) => ({
    default: m.AIToolsSection,
  }))
);
const ReviewsSection = lazy(() =>
  import("@/components/sections/reviews-section").then((m) => ({
    default: m.ReviewsSection,
  }))
);
const CTASection = lazy(() =>
  import("@/components/sections/cta-section").then((m) => ({
    default: m.CTASection,
  }))
);

const SectionFallback = (
  <div className="bg-muted/20 mx-auto my-12 h-48 w-full max-w-7xl animate-pulse rounded-lg" />
);

interface HomePageClientProps {
  initialCategories: ProjectFilterOption[];
  initialError?: string | null;
  initialFilter: string;
  initialIsLoggedIn: boolean;
  initialNextCursor?: string | null;
  initialProjects: Project[];
  initialSort: SortBy;
  initialTestimonials: Testimonial[];
  initialUser: User | null;
  initialVibeVideos: VibeVideo[];
}

function scrollToShowcase() {
  document
    .querySelector("#projects")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}

export default function HomePageClient({
  initialIsLoggedIn,
  initialUser,
  initialProjects,
  initialNextCursor = null,
  initialError = null,
  initialCategories,
  initialFilter,
  initialSort,
  initialVibeVideos,
  initialTestimonials,
}: HomePageClientProps) {
  return (
    <main className="bg-background min-h-screen" id="main-content">
      <HomeStructuredData />

      <Navbar
        isLoggedIn={initialIsLoggedIn}
        showNavigation={true}
        user={initialUser ?? undefined}
      />

      <HeroSection
        handleViewShowcase={scrollToShowcase}
        joinHref={JOIN_COMMUNITY_URL}
      />

      <ErrorBoundary sectionName="Project Showcase">
        <ProjectShowcaseProvider
          initialCategories={initialCategories}
          initialError={initialError}
          initialFilter={initialFilter}
          initialNextCursor={initialNextCursor}
          initialProjects={initialProjects}
          initialSort={initialSort}
        >
          <ProjectShowcase />
        </ProjectShowcaseProvider>
      </ErrorBoundary>

      {/* Hidden until there are real videos to show. */}
      {initialVibeVideos.length > 0 ? (
        <ErrorBoundary sectionName="Video Showcase">
          <section className="py-12 sm:py-16 lg:py-20">
            <div className="mx-auto max-w-7xl px-2 sm:px-4 lg:px-8">
              <Suspense fallback={SectionFallback}>
                <YouTubeVideoShowcase vibeVideos={initialVibeVideos} />
              </Suspense>
            </div>
          </section>
        </ErrorBoundary>
      ) : null}

      <Suspense fallback={SectionFallback}>
        <CommunityFeaturesSection />
      </Suspense>

      <Suspense fallback={SectionFallback}>
        <AIToolsSection />
      </Suspense>

      <Suspense fallback={SectionFallback}>
        <ReviewsSection approvedTestimonials={initialTestimonials} />
      </Suspense>

      <FAQSection />

      <Suspense fallback={SectionFallback}>
        <CTASection joinHref={JOIN_COMMUNITY_URL} />
      </Suspense>

      <Footer />
    </main>
  );
}
