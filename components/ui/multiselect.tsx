"use client";

import { Cross2Icon } from "@radix-ui/react-icons";
import { Command as CommandPrimitive, useCommandState } from "cmdk";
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
  [key: string]: string | boolean | undefined;
}

interface GroupOption {
  [key: string]: Option[];
}

interface MultipleSelectorProps {
  badgeClassName?: string;
  className?: string;
  commandProps?: React.ComponentPropsWithoutRef<typeof Command>;
  creatable?: boolean;
  defaultOptions?: Option[];
  delay?: number;
  disabled?: boolean;
  emptyIndicator?: React.ReactNode;
  groupBy?: string;
  hideClearAllButton?: boolean;
  hidePlaceholderWhenSelected?: boolean;
  inputProps?: Omit<
    React.ComponentPropsWithoutRef<typeof CommandPrimitive.Input>,
    "value" | "placeholder" | "disabled"
  >;
  loadingIndicator?: React.ReactNode;
  maxSelected?: number;
  onChange?: (options: Option[]) => void;
  onMaxSelected?: (maxLimit: number) => void;
  onSearch?: (value: string) => Promise<Option[]>;
  onSearchSync?: (value: string) => Option[];
  options?: Option[];
  placeholder?: string;
  selectFirstItem?: boolean;
  triggerSearchOnFocus?: boolean;
  value?: Option[];
}

export interface MultipleSelectorRef {
  focus: () => void;
  input: HTMLInputElement;
  reset: () => void;
  selectedValue: Option[];
}

export function useDebounce<T>(value: T, delay?: number): T {
  const [debouncedValue, setDebouncedValue] = React.useState<T>(value);

  React.useEffect(() => {
    const timer = setTimeout(() => setDebouncedValue(value), delay || 500);
    return () => {
      clearTimeout(timer);
    };
  }, [value, delay]);

  return debouncedValue;
}

function transToGroupOption(options: Option[], groupBy?: string) {
  if (options.length === 0) {
    return {};
  }
  if (!groupBy) {
    return {
      "": options,
    };
  }

  const groupOption: GroupOption = {};
  for (const option of options) {
    const key = (option[groupBy] as string) || "";
    if (!groupOption[key]) {
      groupOption[key] = [];
    }
    groupOption[key].push(option);
  }
  return groupOption;
}

function removePickedOption(groupOption: GroupOption, picked: Option[]) {
  const cloneOption = JSON.parse(JSON.stringify(groupOption)) as GroupOption;

  for (const [key, value] of Object.entries(cloneOption)) {
    cloneOption[key] = value.filter(
      (val) => !picked.some((p) => p.value === val.value)
    );
  }
  return cloneOption;
}

function isOptionsExist(groupOption: GroupOption, targetOption: Option[]) {
  for (const [, value] of Object.entries(groupOption)) {
    if (
      value.some((option) => targetOption.find((p) => p.value === option.value))
    ) {
      return true;
    }
  }
  return false;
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
  ref,
  value,
  onChange,
  placeholder,
  defaultOptions: arrayDefaultOptions = [],
  options: arrayOptions,
  delay,
  onSearch,
  onSearchSync,
  loadingIndicator,
  emptyIndicator,
  maxSelected = Number.MAX_SAFE_INTEGER,
  onMaxSelected,
  hidePlaceholderWhenSelected,
  disabled,
  groupBy,
  className,
  badgeClassName,
  selectFirstItem = true,
  creatable = false,
  triggerSearchOnFocus = false,
  commandProps,
  inputProps,
  hideClearAllButton = false,
}: MultipleSelectorProps & { ref?: React.Ref<MultipleSelectorRef> }) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [open, setOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  const [selected, setSelected] = React.useState<Option[]>(value || []);
  const [options, setOptions] = React.useState<GroupOption>(
    transToGroupOption(arrayDefaultOptions, groupBy)
  );
  const [inputValue, setInputValue] = React.useState("");
  const debouncedSearchTerm = useDebounce(inputValue, delay || 500);

  React.useImperativeHandle(
    ref,
    () => ({
      selectedValue: [...selected],
      input: inputRef.current as HTMLInputElement,
      focus: () => inputRef.current?.focus(),
      reset: () => setSelected([]),
    }),
    [selected]
  );

  const handleUnselect = React.useCallback(
    (option: Option) => {
      const newOptions = selected.filter((s) => s.value !== option.value);
      setSelected(newOptions);
      onChange?.(newOptions);
    },
    [onChange, selected]
  );

  const handleKeyDown = React.useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      const input = inputRef.current;
      if (input) {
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
      }
    },
    [handleUnselect, selected]
  );

  React.useEffect(() => {
    if (value) {
      setSelected(value);
    }
  }, [value]);

  React.useEffect(() => {
    if (!arrayOptions || onSearch) {
      return;
    }
    const newOption = transToGroupOption(arrayOptions || [], groupBy);
    if (JSON.stringify(newOption) !== JSON.stringify(options)) {
      setOptions(newOption);
    }
  }, [arrayOptions, groupBy, onSearch, options]);

  React.useEffect(() => {
    const doSearchSync = () => {
      const res = onSearchSync?.(debouncedSearchTerm);
      setOptions(transToGroupOption(res || [], groupBy));
    };

    const exec = () => {
      if (!(onSearchSync && open)) {
        return;
      }
      if (triggerSearchOnFocus) {
        doSearchSync();
      }
      if (debouncedSearchTerm) {
        doSearchSync();
      }
    };

    exec();
  }, [debouncedSearchTerm, groupBy, open, triggerSearchOnFocus, onSearchSync]);

  React.useEffect(() => {
    const doSearch = async () => {
      setIsLoading(true);
      const res = await onSearch?.(debouncedSearchTerm);
      setOptions(transToGroupOption(res || [], groupBy));
      setIsLoading(false);
    };

    const exec = async () => {
      if (!(onSearch && open)) {
        return;
      }
      if (triggerSearchOnFocus) {
        await doSearch();
      }
      if (debouncedSearchTerm) {
        await doSearch();
      }
    };

    void exec();
  }, [debouncedSearchTerm, groupBy, open, triggerSearchOnFocus, onSearch]);

  let commandFilter = commandProps?.filter;
  if (!commandFilter && creatable) {
    commandFilter = (itemValue: string, search: string) =>
      itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : -1;
  }

  const renderCreatableItem = () => {
    if (!creatable) {
      return;
    }
    if (
      isOptionsExist(options, [{ value: inputValue, label: inputValue }]) ||
      selected.some((s) => s.value === inputValue)
    ) {
      return;
    }
    if (!inputValue || inputValue.length === 0) {
      return;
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
            onMaxSelected?.(selected.length);
            return;
          }
          setInputValue("");
          const newOptions = [
            ...selected,
            { value: itemValue, label: itemValue },
          ];
          setSelected(newOptions);
          onChange?.(newOptions);
        }}
        value={inputValue}
      >
        {`Create "${inputValue}"`}
      </CommandItem>
    );
  };

  const EmptyItem = React.useCallback(() => {
    if (!emptyIndicator) {
      return;
    }
    return <CommandEmpty>{emptyIndicator}</CommandEmpty>;
  }, [emptyIndicator]);

  const selectables = React.useMemo<GroupOption>(
    () => removePickedOption(options, selected),
    [options, selected]
  );

  return (
    <Command
      ref={dropdownRef}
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
          !hideClearAllButton && "pe-9",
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
              className={cn(
                "animate-fadeIn bg-background text-secondary-foreground hover:bg-background relative inline-flex h-7 cursor-default items-center rounded-md border border-solid ps-2 pe-7 pl-2 text-xs font-medium transition-all disabled:cursor-not-allowed disabled:opacity-50 data-[fixed]:pe-2",
                badgeClassName
              )}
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
                <Cross2Icon
                  aria-hidden="true"
                  height={14}
                  strokeWidth={2}
                  width={14}
                />
              </button>
            </div>
          ))}
          <CommandPrimitive.Input
            {...inputProps}
            className={cn(
              "placeholder:text-muted-foreground flex-1 bg-transparent outline-none disabled:cursor-not-allowed",
              {
                "w-full": hidePlaceholderWhenSelected,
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
              if (triggerSearchOnFocus) {
                onSearch?.(debouncedSearchTerm);
              }
              inputProps?.onFocus?.(event);
            }}
            onValueChange={(nextValue) => {
              setInputValue(nextValue);
              inputProps?.onValueChange?.(nextValue);
            }}
            placeholder={
              hidePlaceholderWhenSelected && selected.length !== 0
                ? ""
                : placeholder
            }
            ref={inputRef}
            value={inputValue}
          />
          <button
            aria-label="Clear all"
            className={cn(
              "text-muted-foreground/80 hover:text-foreground focus-visible:outline-ring/70 absolute end-0 top-0 flex size-9 items-center justify-center rounded-lg border border-transparent transition-colors focus-visible:outline focus-visible:outline-2",
              (hideClearAllButton ||
                disabled ||
                selected.length < 1 ||
                selected.filter((s) => s.fixed).length === selected.length) &&
                "hidden"
            )}
            onClick={() => {
              setSelected(selected.filter((s) => s.fixed));
              onChange?.(selected.filter((s) => s.fixed));
            }}
            type="button"
          >
            <Cross2Icon
              aria-hidden="true"
              height={16}
              strokeWidth={2}
              width={16}
            />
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
              {isLoading ? (
                loadingIndicator
              ) : (
                <>
                  {EmptyItem()}
                  {renderCreatableItem()}
                  {!selectFirstItem && (
                    <CommandItem className="hidden" value="-" />
                  )}
                  {Object.entries(selectables).map(([key, dropdowns]) => (
                    <CommandGroup
                      className="h-full overflow-auto"
                      heading={key}
                      key={key}
                    >
                      {dropdowns.map((option) => (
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
                              onMaxSelected?.(selected.length);
                              return;
                            }
                            setInputValue("");
                            const newOptions = [...selected, option];
                            setSelected(newOptions);
                            onChange?.(newOptions);
                            setOpen(false);
                            inputRef.current?.blur();
                          }}
                          value={option.value}
                        >
                          {option.label}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  ))}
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
