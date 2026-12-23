import { createFileRoute } from "@tanstack/react-router";
import { PrivacyPolicyClient } from "@/app/privacy-policy/privacy-policy-client";
import { staticPageHead } from "@/lib/seo/page-meta";

export const Route = createFileRoute("/privacy-policy")({
  head: ({ match }) =>
    staticPageHead("privacy", "/privacy-policy", match.context.locale),
  component: PrivacyPolicyRoute,
});

function PrivacyPolicyRoute() {
  return <PrivacyPolicyClient />;
}
