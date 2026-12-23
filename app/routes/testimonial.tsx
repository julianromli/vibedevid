import { createFileRoute } from "@tanstack/react-router";
import { TestimonialPageClient } from "@/app/testimonial/testimonial-page-client";
import { metaT } from "@/lib/seo/page-meta";
import { NOINDEX_META } from "@/lib/seo/site-url";

export const Route = createFileRoute("/testimonial")({
  head: ({ match }) => ({
    meta: [
      { title: metaT(match.context.locale)("pages.testimonial.title") },
      NOINDEX_META,
    ],
  }),
  component: TestimonialRoute,
});

function TestimonialRoute() {
  return <TestimonialPageClient />;
}
