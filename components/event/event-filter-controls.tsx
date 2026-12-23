/**
 * Event Filter Controls Component
 * Provides filter dropdowns for event filtering by category, location, and sort
 */

import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { EventCategory, EventLocationType } from "@/types/events";

type ViewMode = "grid" | "list";

interface EventFilterControlsProps {
  selectedCategory: EventCategory | "All";
  selectedLocation: EventLocationType | "All";
  selectedSort: "nearest" | "latest";
  setSelectedCategory: (category: EventCategory | "All") => void;
  setSelectedLocation: (location: EventLocationType | "All") => void;
  setSelectedSort: (sort: "nearest" | "latest") => void;
  setViewMode: (mode: ViewMode) => void;
  viewMode: ViewMode;
}

export function EventFilterControls({
  selectedCategory,
  setSelectedCategory,
  selectedLocation,
  setSelectedLocation,
  selectedSort,
  setSelectedSort,
  viewMode,
  setViewMode,
}: EventFilterControlsProps) {
  const categoryOptions: Array<EventCategory | "All"> = [
    "All",
    "workshop",
    "meetup",
    "conference",
    "hackathon",
  ];
  const locationOptions: Array<EventLocationType | "All"> = [
    "All",
    "online",
    "offline",
    "hybrid",
  ];
  const { t } = useTranslation("eventList");
  const sortOptions: Array<{ value: "nearest" | "latest"; label: string }> = [
    { value: "nearest", label: t("sortNearest") },
    { value: "latest", label: t("sortLatest") },
  ];
  // Category and location values (Workshop, Online, …) read the same in both
  // locales, so only "All" is translated.
  const toOption = <T extends string>(value: T | "All") => ({
    value,
    label:
      value === "All"
        ? t("all")
        : value.charAt(0).toUpperCase() + value.slice(1),
  });

  return (
    <div className="flex flex-wrap items-center gap-4">
      <FilterDropdown
        label={t("category")}
        onSelect={setSelectedCategory}
        options={categoryOptions.map(toOption)}
        selectedValue={selectedCategory}
      />

      <FilterDropdown
        label={t("location")}
        onSelect={setSelectedLocation}
        options={locationOptions.map(toOption)}
        selectedValue={selectedLocation}
      />

      <FilterDropdown
        label={t("sort")}
        onSelect={setSelectedSort}
        options={sortOptions}
        selectedValue={selectedSort}
      />

      {/* View Mode Toggle */}
      <fieldset
        aria-label={t("viewMode")}
        className="border-border flex rounded-md border"
      >
        <button
          aria-label={t("gridView")}
          aria-pressed={viewMode === "grid"}
          className={`flex items-center justify-center rounded-l-md p-2 transition-colors pointer-coarse:size-11 ${
            viewMode === "grid"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted/50"
          }`}
          onClick={() => setViewMode("grid")}
          type="button"
        >
          <LayoutGrid className="h-4 w-4" />
        </button>
        <button
          aria-label={t("listView")}
          aria-pressed={viewMode === "list"}
          className={`border-border flex items-center justify-center rounded-r-md border-l p-2 transition-colors pointer-coarse:size-11 ${
            viewMode === "list"
              ? "bg-muted text-foreground"
              : "text-muted-foreground hover:bg-muted/50"
          }`}
          onClick={() => setViewMode("list")}
          type="button"
        >
          <List className="h-4 w-4" />
        </button>
      </fieldset>
    </div>
  );
}

interface FilterDropdownProps<T extends string> {
  label: string;
  onSelect: (value: T) => void;
  options: Array<{ value: T; label: string }>;
  selectedValue: T;
}

function FilterDropdown<T extends string>({
  label,
  options,
  selectedValue,
  onSelect,
}: FilterDropdownProps<T>) {
  const selectedLabel =
    options.find((opt) => opt.value === selectedValue)?.label ?? label;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className="flex items-center gap-2 data-[state=open]:[&>svg]:rotate-180"
          variant="outline"
        >
          {label}: {selectedLabel}
          <ChevronDown className="h-4 w-4 transition-transform motion-reduce:transition-none" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-48">
        <DropdownMenuRadioGroup
          onValueChange={(value) => onSelect(value as T)}
          value={selectedValue}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
