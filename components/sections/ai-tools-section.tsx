"use client";

/**
 * AI Tools Section Component
 * Displays grid of AI coding tools and integrations
 */

import { Image } from "@unpic/react";
import { useTranslation } from "react-i18next";
import { IntegrationCard } from "@/components/ui/integration-card";
import {
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion-wrapper";

export function AIToolsSection() {
  const { t } = useTranslation("aiTools");
  const buttonLabel = t("learnMore");

  return (
    <section className="py-20" data-animate id="integrations">
      <div className="mx-auto max-w-5xl px-6">
        <ScrollReveal className="mb-12 text-center">
          <h2 className="text-foreground mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
            {t("title")}
          </h2>
          <p className="text-muted-foreground mx-auto mt-6 max-w-2xl text-xl">
            {t("description")}
          </p>
        </ScrollReveal>

        <StaggerContainer className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.claudeCode.description")}
              link="https://code.claude.com/"
              title="Claude Code"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="Claude Code"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://unpkg.com/@lobehub/icons-static-svg@latest/icons/claude.svg"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>

          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.opencode.description")}
              link="https://opencode.ai/"
              title="OpenCode"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="OpenCode"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://elyql1q8be.ufs.sh/f/SidHyTM6vHFNmd7UKUS3qiwQIZJ918ETlWxte5zyo0VpXdFf"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>

          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.droid.description")}
              link="https://factory.ai/"
              title="Droid"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="Droid"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://avatars.githubusercontent.com/u/131064358?s=200&v=4"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>

          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.antigravity.description")}
              link="https://antigravity.google/"
              title="Antigravity"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="Antigravity"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://unpkg.com/@lobehub/icons-static-svg@latest/icons/google.svg"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>

          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.cursor.description")}
              link="https://cursor.com/"
              title="Cursor"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="Cursor"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://unpkg.com/@lobehub/icons-static-svg@latest/icons/cursor.svg"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>

          <StaggerItem>
            <IntegrationCard
              buttonLabel={buttonLabel}
              description={t("tools.kiro.description")}
              link="https://kiro.dev/"
              title="Kiro"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
                <Image
                  alt="Kiro"
                  className="h-8 w-8"
                  height={32}
                  loading="lazy"
                  src="https://unpkg.com/@lobehub/icons-static-svg@latest/icons/kiro.svg"
                  width={32}
                />
              </div>
            </IntegrationCard>
          </StaggerItem>
        </StaggerContainer>
      </div>
    </section>
  );
}
