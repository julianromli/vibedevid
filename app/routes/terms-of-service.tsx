import { createFileRoute } from "@tanstack/react-router";
import { TermsOfServiceClient } from "@/app/terms-of-service/terms-of-service-client";
import { staticPageHead } from "@/lib/seo/page-meta";

export const Route = createFileRoute("/terms-of-service")({
  head: ({ match }) =>
    staticPageHead("terms", "/terms-of-service", match.context.locale),
  component: TermsOfServiceRoute,
});

function TermsOfServiceRoute() {
  return <TermsOfServiceClient />;
}
