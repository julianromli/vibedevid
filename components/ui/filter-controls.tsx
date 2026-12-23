/**
 * A single-choice dropdown (category filter, sort order) built on the Radix
 * dropdown menu, so it gets keyboard navigation, Escape and outside-click
 * closing for free.
 */

import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface FilterControlsProps<T extends string> {
  align?: "start" | "end";
  filterOptions: Array<{ value: T; label: string }>;
  selectedFilter: T;
  setSelectedFilter: (filter: T) => void;
  triggerClassName?: string;
}

export function FilterControls<T extends string>({
  align = "start",
  filterOptions,
  selectedFilter,
  setSelectedFilter,
  triggerClassName,
}: FilterControlsProps<T>) {
  const selectedOption = filterOptions.find(
    (option) => option.value === selectedFilter
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn(
            "flex items-center gap-2 data-[state=open]:[&>svg]:rotate-180",
            triggerClassName
          )}
          variant="outline"
        >
          {selectedOption?.label ?? filterOptions[0]?.label}
          <ChevronDown className="h-4 w-4 transition-transform motion-reduce:transition-none" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="w-48">
        <DropdownMenuRadioGroup
          onValueChange={(value) => setSelectedFilter(value as T)}
          value={selectedFilter}
        >
          {filterOptions.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
