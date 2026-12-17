"use client";

import { CommandMenu } from "./command-menu";
import type { SearchContextType } from "./search-context";
import { SearchContext } from "./search-context";

interface Props {
  children: React.ReactNode;
  value: SearchContextType;
}

export default function SearchProvider({ children, value }: Props) {
  return (
    <SearchContext.Provider value={value}>
      {children}
      <CommandMenu />
    </SearchContext.Provider>
  );
}

export { useSearch } from "./search-context";
