import { Search } from "lucide-react";
import type { FormEvent } from "react";
import { Input } from "@/components/ui/input";

interface FilterSearchProps {
  label: string;
  /** Called on Enter with the trimmed query, or undefined when empty. */
  onSearch: (search: string | undefined) => void;
  /** Current query from the URL. */
  value: string | undefined;
}

/**
 * Board search box. Uncontrolled and keyed on the URL value, so it resets
 * when the URL changes (Clear, back/forward) and submits on Enter.
 */
export function FilterSearch({ label, onSearch, value }: FilterSearchProps) {
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const query = new FormData(event.currentTarget).get("search");
    onSearch(
      typeof query === "string" && query.trim() ? query.trim() : undefined
    );
  };

  return (
    <form className="relative max-w-sm flex-1" onSubmit={handleSubmit}>
      <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
      <Input
        aria-label={label}
        className="pl-10"
        defaultValue={value ?? ""}
        key={value ?? ""}
        name="search"
        placeholder={`${label}...`}
        type="search"
      />
    </form>
  );
}
