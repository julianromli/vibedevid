import type { useEditor } from "novel";
import { useCallback, useSyncExternalStore } from "react";

type NovelEditor = ReturnType<typeof useEditor>["editor"];

/**
 * Read a value from the editor and re-render when it changes.
 *
 * novel's `useEditor()` only returns the editor instance, so components that
 * read `editor.isActive(...)` during render go stale after a command or a
 * selection change. This subscribes to every transaction (which covers
 * selection changes) and re-renders only when `selector` returns a different
 * value, so return a primitive (string, boolean), not a new object.
 */
export function useEditorSelector<T extends string | boolean>(
  editor: NovelEditor,
  selector: (editor: NonNullable<NovelEditor>) => T,
  fallback: T
): T {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!editor) {
        return () => undefined;
      }
      editor.on("transaction", onChange);
      return () => {
        editor.off("transaction", onChange);
      };
    },
    [editor]
  );

  return useSyncExternalStore(
    subscribe,
    () => (editor ? selector(editor) : fallback),
    () => fallback
  );
}
