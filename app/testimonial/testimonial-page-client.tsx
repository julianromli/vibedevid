import { useTranslation } from "react-i18next";
import { TestimonialForm } from "@/components/testimonial/testimonial-form";
import { Footer } from "@/components/ui/footer";
import { Navbar } from "@/components/ui/navbar";

export function TestimonialPageClient() {
  const { t } = useTranslation("testimonialSubmit");

  return (
    <div className="bg-background min-h-svh">
      <Navbar showNavigation={true} />

      <main
        className="pt-28 pb-16 outline-none"
        id="main-content"
        tabIndex={-1}
      >
        <div className="mx-auto max-w-xl px-4 sm:px-6">
          <header className="mb-8 space-y-2">
            <h1 className="text-3xl font-bold tracking-tight text-balance">
              {t("title")}
            </h1>
            <p className="text-muted-foreground text-pretty">
              {t("description")}
            </p>
          </header>
          <TestimonialForm />
        </div>
      </main>

      <Footer />
    </div>
  );
}
