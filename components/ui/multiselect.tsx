import { Command as CommandPrimitive, useCommandState } from "cmdk";
import { X } from "lucide-react";
import * as React from "react";
import {
  Command,
  CommandGroup,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";

export interface Option {
  disable?: boolean;
  fixed?: boolean;
  label: string;
  value: string;
}

interface MultipleSelectorProps {
  className?: string;
  commandProps?: React.ComponentPropsWithoutRef<typeof Command>;
  creatable?: boolean;
  defaultOptions?: Option[];
  disabled?: boolean;
  emptyIndicator?: React.ReactNode;
  inputProps?: Omit<
    React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>,
    "value" | "placeholder" | "disabled"
  >;
  maxSelected?: number;
  onChange: (options: Option[]) => void;
  /** Loads options for the typed text (debounced). Turns off cmdk's own filtering. */
  onSearch?: (value: string) => Promise<Option[]>;
  placeholder?: string;
  value: Option[];
}

function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

function CommandEmpty({ className, ...props }: React.ComponentProps<"div">) {
  const render = useCommandState((state) => state.filtered.count === 0);
  if (!render) {
    return null;
  }
  return (
    <div
      className={cn("px-2 py-4 text-center text-sm", className)}
      // biome-ignore lint/suspicious/noUnknownAttribute: cmdk-empty is required by cmdk's [cmdk-empty] CSS selectors
      cmdk-empty=""
      role="presentation"
      {...props}
    />
  );
}

function MultipleSelector({
  value: selected,
  onChange,
  placeholder,
  defaultOptions = [],
  onSearch,
  emptyIndicator,
  maxSelected = Number.MAX_SAFE_INTEGER,
  disabled,
  className,
  creatable = false,
  commandProps,
  inputProps,
}: MultipleSelectorProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const [options, setOptions] = React.useState<Option[]>(defaultOptions);
  const [inputValue, setInputValue] = React.useState("");
  const debouncedSearchTerm = useDebounce(inputValue, 500);
  // Only the newest search may write its results; slower, older ones are dropped.
  const latestSearchRef = React.useRef(0);

  const handleUnselect = (option: Option) => {
    onChange(selected.filter((s) => s.value !== option.value));
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const input = inputRef.current;
    if (!input) {
      return;
    }
    if (
      (e.key === "Delete" || e.key === "Backspace") &&
      input.value === "" &&
      selected.length > 0
    ) {
      const lastSelectOption = selected.at(-1);
      if (lastSelectOption && !lastSelectOption.fixed) {
        handleUnselect(lastSelectOption);
      }
    }
    if (e.key === "Escape") {
      input.blur();
    }
  };

  // cmdk always renders its combobox input with aria-expanded="true" and puts
  // our props first, so a prop cannot override it. Set the real state on the
  // DOM node instead; React leaves it alone because cmdk's value never changes.
  React.useEffect(() => {
    inputRef.current?.setAttribute("aria-expanded", String(open));
  }, [open]);

  React.useEffect(() => {
    if (!(onSearch && open && debouncedSearchTerm)) {
      return;
    }
    latestSearchRef.current += 1;
    const request = latestSearchRef.current;
    setIsLoading(true);
    onSearch(debouncedSearchTerm).then(
      (results) => {
        if (request === latestSearchRef.current) {
          setOptions(results);
          setIsLoading(false);
        }
      },
      () => {
        if (request === latestSearchRef.current) {
          setIsLoading(false);
        }
      }
    );
  }, [debouncedSearchTerm, open, onSearch]);

  let commandFilter = commandProps?.filter;
  if (!commandFilter && creatable) {
    commandFilter = (itemValue: string, search: string) =>
      itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : -1;
  }

  const renderCreatableItem = () => {
    if (
      !(creatable && inputValue) ||
      options.some((option) => option.value === inputValue) ||
      selected.some((s) => s.value === inputValue)
    ) {
      return null;
    }

    return (
      <CommandItem
        className="mx-1 mb-1 cursor-pointer"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onSelect={(itemValue: string) => {
          if (selected.length >= maxSelected) {
            return;
          }
          setInputValue("");
          onChange([...selected, { value: itemValue, label: itemValue }]);
        }}
        value={inputValue}
      >
        {`Create "${inputValue}"`}
      </CommandItem>
    );
  };

  const selectables = options.filter(
    (option) => !selected.some((s) => s.value === option.value)
  );

  return (
    <Command
      {...commandProps}
      className={cn(
        "h-auto overflow-visible bg-transparent",
        commandProps?.className
      )}
      filter={commandFilter}
      onKeyDown={(e) => {
        handleKeyDown(e);
        commandProps?.onKeyDown?.(e);
      }}
      shouldFilter={
        commandProps?.shouldFilter === undefined
          ? !onSearch
          : commandProps.shouldFilter
      }
    >
      {/* biome-ignore lint/a11y/noStaticElementInteractions: pointer-only convenience that forwards clicks on the field chrome to the inner input, which is itself keyboard-focusable */}
      {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions: same click-to-focus wrapper; the real control is the inner input */}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: keyboard users tab straight to the inner input, so no key handler is needed */}
      <div
        className={cn(
          "border-input focus-within:border-ring focus-within:ring-ring/20 relative min-h-[38px] rounded-lg border text-sm transition-shadow focus-within:ring-[3px] focus-within:outline-none has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50",
          {
            "p-1": selected.length !== 0,
            "cursor-text": !disabled && selected.length !== 0,
          },
          // After p-1 so tailwind-merge keeps room for the clear-all button.
          "pe-9",
          className
        )}
        onClick={() => {
          if (disabled) {
            return;
          }
          inputRef.current?.focus();
        }}
      >
        <div className="flex flex-wrap gap-1">
          {selected.map((option) => (
            <div
              className="animate-fadeIn bg-background text-secondary-foreground hover:bg-background relative inline-flex h-7 cursor-default items-center rounded-md border border-solid ps-2 pe-7 pl-2 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 data-[fixed]:pe-2"
              data-disabled={disabled || undefined}
              data-fixed={option.fixed}
              key={option.value}
            >
              {option.label}
              <button
                aria-label="Remove"
                className="text-muted-foreground/80 hover:text-foreground focus-visible:outline-ring/70 absolute -inset-y-px -end-px flex size-7 items-center justify-center rounded-e-lg border border-transparent p-0 outline-0 transition-colors focus-visible:outline focus-visible:outline-2"
                onClick={() => handleUnselect(option)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    handleUnselect(option);
                  }
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                type="button"
              >
                <X aria-hidden="true" size={14} strokeWidth={2} />
              </button>
            </div>
          ))}
          <CommandPrimitive.Input
            {...inputProps}
            className={cn(
              "placeholder:text-muted-foreground flex-1 bg-transparent outline-none disabled:cursor-not-allowed",
              {
                "px-3 py-2": selected.length === 0,
                "ml-1": selected.length !== 0,
              },
              inputProps?.className
            )}
            disabled={disabled}
            onBlur={(event) => {
              if (open) {
                setOpen(false);
              }
              inputProps?.onBlur?.(event);
            }}
            onFocus={(event) => {
              setOpen(true);
              inputProps?.onFocus?.(event);
            }}
            onValueChange={(nextValue) => {
              setInputValue(nextValue);
              inputProps?.onValueChange?.(nextValue);
            }}
            placeholder={placeholder}
            ref={inputRef}
            value={inputValue}
          />
          <button
            aria-label="Clear all"
            className={cn(
              "text-muted-foreground/80 hover:text-foreground focus-visible:outline-ring/70 absolute end-0 top-0 flex size-9 items-center justify-center rounded-lg border border-transparent transition-colors focus-visible:outline focus-visible:outline-2",
              (disabled || selected.every((s) => s.fixed)) && "hidden"
            )}
            onClick={() => onChange(selected.filter((s) => s.fixed))}
            type="button"
          >
            <X aria-hidden="true" size={16} strokeWidth={2} />
          </button>
        </div>
      </div>
      <div className="relative">
        <div
          className={cn(
            "border-input absolute top-2 z-10 w-full overflow-hidden rounded-lg border",
            "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
            !open && "hidden"
          )}
          data-state={open ? "open" : "closed"}
        >
          {open ? (
            <CommandList
              className="bg-popover text-popover-foreground shadow-lg shadow-black/5 outline-none"
              onMouseEnter={() => setOpen(true)}
              onMouseLeave={() => setOpen(false)}
              onMouseUp={() => inputRef.current?.focus()}
            >
              {isLoading ? null : (
                <>
                  {emptyIndicator ? (
                    <CommandEmpty>{emptyIndicator}</CommandEmpty>
                  ) : null}
                  {renderCreatableItem()}
                  {selectables.length > 0 && (
                    <CommandGroup className="h-full overflow-auto">
                      {selectables.map((option) => (
                        <CommandItem
                          className={cn(
                            "cursor-pointer",
                            option.disable && "cursor-not-allowed opacity-50"
                          )}
                          disabled={option.disable}
                          key={option.value}
                          onMouseDown={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                          onSelect={() => {
                            if (selected.length >= maxSelected) {
                              return;
                            }
                            setInputValue("");
                            onChange([...selected, option]);
                            setOpen(false);
                            inputRef.current?.blur();
                          }}
                          value={option.value}
                        >
                          {option.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  )}
                </>
              )}
            </CommandList>
          ) : null}
        </div>
      </div>
    </Command>
  );
}

MultipleSelector.displayName = "MultipleSelector";
export default MultipleSelector;
