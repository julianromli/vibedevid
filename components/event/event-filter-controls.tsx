/**
 * Event Filter Controls Component
 * Provides filter dropdowns for event filtering by category, location, and sort
 */

import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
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
  const sortOptions: Array<{ value: "nearest" | "latest"; label: string }> = [
    { value: "nearest", label: "Terdekat" },
    { value: "latest", label: "Terbaru" },
  ];

  return (
    <div className="flex flex-wrap items-center gap-4">
      {/* Category Filter */}
      <FilterDropdown
        label="Kategori"
        onSelect={setSelectedCategory}
        options={categoryOptions.map((cat) => ({
          value: cat,
          label:
            cat === "All"
              ? "Semua"
              : cat.charAt(0).toUpperCase() + cat.slice(1),
        }))}
        selectedValue={selectedCategory}
      />

      {/* Location Filter */}
      <FilterDropdown
        label="Lokasi"
        onSelect={setSelectedLocation}
        options={locationOptions.map((loc) => ({
          value: loc,
          label:
            loc === "All"
              ? "Semua"
              : loc.charAt(0).toUpperCase() + loc.slice(1),
        }))}
        selectedValue={selectedLocation}
      />

      {/* Sort Control */}
      <FilterDropdown
        label="Urutkan"
        onSelect={setSelectedSort}
        options={sortOptions}
        selectedValue={selectedSort}
      />

      {/* View Mode Toggle */}
      <div className="border-border flex rounded-md border">
        <button
          aria-label="Grid view"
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
          aria-label="List view"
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
      </div>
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
  const [isOpen, setIsOpen] = useState(false);
  const selectedLabel =
    options.find((opt) => opt.value === selectedValue)?.label || label;

  return (
    <div className="relative">
      <Button
        className="flex items-center gap-2"
        onClick={() => setIsOpen(!isOpen)}
        variant="outline"
      >
        {label}: {selectedLabel}
        <ChevronDown
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </Button>

      {isOpen ? (
        <div className="border-border bg-background absolute top-full left-0 z-10 mt-2 w-48 rounded-lg border shadow-lg">
          <div className="p-2">
            {options.map((option) => (
              <button
                className={`hover:bg-muted w-full rounded-md px-3 py-2 text-left text-sm transition-colors ${
                  selectedValue === option.value
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground"
                }`}
                key={option.value}
                onClick={() => {
                  onSelect(option.value);
                  setIsOpen(false);
                }}
                type="button"
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
