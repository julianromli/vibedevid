import { useTranslation } from "react-i18next";
import {
  authInputClassName,
  fieldClassName,
} from "@/components/ui/form-classes";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { FieldStepProps } from "@/components/ui/submit-project-form/field-parts";
import {
  CharCounter,
  FieldFooter,
  FieldLabel,
  fieldAria,
} from "@/components/ui/submit-project-form/field-parts";
import { Textarea } from "@/components/ui/textarea";
import type { Category } from "@/lib/categories";
import { PROJECT_LIMITS } from "@/lib/project-submission";
import { cn } from "@/lib/utils";

const { MAX_TITLE_LENGTH, MAX_TAGLINE_LENGTH, MAX_DESCRIPTION_LENGTH } =
  PROJECT_LIMITS;

export interface BasicsStepProps extends FieldStepProps {
  categories: Category[];
  category: string;
  description: string;
  setCategory: (value: string) => void;
  setDescription: (value: string) => void;
  setTagline: (value: string) => void;
  setTitle: (value: string) => void;
  tagline: string;
  title: string;
}

export function BasicsStep({
  title,
  setTitle,
  tagline,
  setTagline,
  description,
  setDescription,
  category,
  setCategory,
  categories,
  errors,
  onFieldBlur,
  disabled,
}: BasicsStepProps) {
  const { t } = useTranslation("projectSubmit");

  return (
    <div className="space-y-6">
      <div>
        <FieldLabel htmlFor="title">{t("form.projectTitle")}</FieldLabel>
        <Input
          aria-required="true"
          autoComplete="off"
          className={cn(authInputClassName, "mt-2")}
          disabled={disabled}
          enterKeyHint="next"
          id="title"
          maxLength={MAX_TITLE_LENGTH}
          name="title"
          onBlur={() => onFieldBlur("title")}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={t("form.projectTitlePlaceholder")}
          value={title}
          {...fieldAria("title", errors)}
        />
        <FieldFooter
          counter={<CharCounter max={MAX_TITLE_LENGTH} value={title} />}
          error={errors.title}
          field="title"
          hint={t("form.titleHint")}
        />
      </div>

      <div>
        <FieldLabel htmlFor="tagline" optional>
          {t("form.tagline")}
        </FieldLabel>
        <Input
          className={cn(authInputClassName, "mt-2")}
          disabled={disabled}
          enterKeyHint="next"
          id="tagline"
          maxLength={MAX_TAGLINE_LENGTH}
          name="tagline"
          onBlur={() => onFieldBlur("tagline")}
          onChange={(e) => setTagline(e.target.value)}
          placeholder={t("form.taglinePlaceholder")}
          value={tagline}
          {...fieldAria("tagline", errors)}
        />
        <FieldFooter
          counter={<CharCounter max={MAX_TAGLINE_LENGTH} value={tagline} />}
          error={errors.tagline}
          field="tagline"
          hint={t("form.taglineHint")}
        />
      </div>

      <div>
        <FieldLabel htmlFor="description">{t("form.description")}</FieldLabel>
        <Textarea
          aria-required="true"
          className={cn(authInputClassName, "mt-2 h-auto min-h-32 py-3")}
          disabled={disabled}
          id="description"
          maxLength={MAX_DESCRIPTION_LENGTH}
          name="description"
          onBlur={() => onFieldBlur("description")}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("form.descriptionPlaceholder")}
          rows={5}
          value={description}
          {...fieldAria("description", errors)}
        />
        <FieldFooter
          counter={
            <CharCounter max={MAX_DESCRIPTION_LENGTH} value={description} />
          }
          error={errors.description}
          field="description"
          hint={t("form.descriptionHint")}
        />
      </div>

      <div>
        <FieldLabel htmlFor="category">{t("form.category")}</FieldLabel>
        <Select
          disabled={disabled}
          name="category"
          onValueChange={setCategory}
          value={category}
        >
          <SelectTrigger
            aria-required="true"
            className={cn(
              fieldClassName,
              authInputClassName,
              // SelectTrigger's own dark fills, shadow and disabled opacity would beat the field look.
              "dark:bg-card dark:hover:bg-card mt-2 w-full shadow-none disabled:opacity-100 data-[size=default]:h-12"
            )}
            id="category"
            {...fieldAria("category", errors, false)}
          >
            <SelectValue placeholder={t("form.selectCategory")} />
          </SelectTrigger>
          <SelectContent>
            {categories.length > 0 ? (
              categories.map((cat) => (
                <SelectItem
                  className="min-h-11 sm:min-h-8"
                  key={cat.id}
                  value={cat.name}
                >
                  {cat.display_name}
                </SelectItem>
              ))
            ) : (
              <SelectItem disabled value="no-categories">
                {t("form.noCategories")}
              </SelectItem>
            )}
          </SelectContent>
        </Select>
        <FieldFooter error={errors.category} field="category" />
      </div>
    </div>
  );
}
