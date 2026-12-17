import { CommandMenu } from "./command-menu";
import type { SearchContextType } from "./search-context";
import { SearchContext } from "./search-context";

interface Props {
  children: React.ReactNode;
  /** Viewer's role; the command menu only lists boards they can open. */
  role?: number | null;
  value: SearchContextType;
}

export default function SearchProvider({ children, role, value }: Props) {
  return (
    <SearchContext.Provider value={value}>
      {children}
      <CommandMenu role={role} />
    </SearchContext.Provider>
  );
}

export { useSearch } from "./search-context";
