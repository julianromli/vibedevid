/**
 * FAQ Section Component
 * Frequently asked questions as a native exclusive accordion (<details name>).
 * The answer's height animates where `::details-content` and
 * `interpolate-size` are supported and snaps open elsewhere.
 */

import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";

interface FAQItem {
  answer: string;
  question: string;
}

function FAQAccordionItem({ faq }: { faq: FAQItem }) {
  return (
    <details
      className="group bg-card text-card-foreground rounded-xl border shadow-sm transition-shadow duration-300 [interpolate-size:allow-keywords] details-content:h-0 details-content:overflow-hidden details-content:transition-[height,content-visibility] details-content:transition-discrete details-content:duration-200 details-content:ease-[cubic-bezier(0.2,0,0,1)] open:shadow-md open:details-content:h-auto motion-reduce:transition-none motion-reduce:details-content:transition-none"
      name="faq"
    >
      <summary className="flex w-full cursor-pointer list-none items-center justify-between p-6 text-left font-semibold [&::-webkit-details-marker]:hidden">
        <span className="pr-4">{faq.question}</span>
        <Plus
          aria-hidden="true"
          className="text-muted-foreground ml-4 h-5 w-5 flex-shrink-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-135 motion-reduce:transition-none"
        />
      </summary>
      <p className="text-muted-foreground px-6 pb-6 text-left leading-relaxed">
        {faq.answer}
      </p>
    </details>
  );
}

export function FAQSection() {
  const { t } = useTranslation("faq");

  const faqItems = t("items", { returnObjects: true }) as Record<
    string,
    FAQItem
  >;
  const faqArray = Object.values(faqItems).filter((item): item is FAQItem =>
    Boolean(item && typeof item.question === "string" && item.answer)
  );

  return (
    <section className="scroll-mt-24 py-20" id="faq">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-16 text-center">
          <h2 className="mb-4 text-4xl font-bold tracking-tight lg:text-5xl">
            {t("title")}
          </h2>
          <p className="text-muted-foreground text-xl">{t("subtitle")}</p>
        </div>

        <div className="space-y-4">
          {faqArray.map((faq) => (
            <FAQAccordionItem faq={faq} key={faq.question} />
          ))}
        </div>
      </div>
    </section>
  );
}
