/** Narrow away null/undefined in tests, failing loudly instead of using `!`. */
export function defined<T>(value: T | null | undefined, label = "value"): T {
  if (value === null || value === undefined) {
    throw new Error(`Expected ${label} to be defined`);
  }
  return value;
}
