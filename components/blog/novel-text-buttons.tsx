import { Bold, Code, Italic, Strikethrough } from "lucide-react";
import { EditorBubbleItem, useEditor } from "novel";
import { Toggle } from "@/components/ui/toggle";
import { cn } from "@/lib/utils";
import { useEditorSelector } from "./use-editor-selector";

interface TextButton {
  action: (editor: ReturnType<typeof useEditor>["editor"]) => void;
  icon: React.ReactNode;
  isActive: (editor: ReturnType<typeof useEditor>["editor"]) => boolean;
  name: string;
}

const TEXT_BUTTONS: TextButton[] = [
  {
    name: "Bold",
    icon: <Bold className="h-4 w-4" />,
    isActive: (editor) => editor?.isActive("bold") ?? false,
    action: (editor) => editor?.chain().focus().toggleBold().run(),
  },
  {
    name: "Italic",
    icon: <Italic className="h-4 w-4" />,
    isActive: (editor) => editor?.isActive("italic") ?? false,
    action: (editor) => editor?.chain().focus().toggleItalic().run(),
  },
  {
    name: "Strikethrough",
    icon: <Strikethrough className="h-4 w-4" />,
    isActive: (editor) => editor?.isActive("strike") ?? false,
    action: (editor) => editor?.chain().focus().toggleStrike().run(),
  },
  {
    name: "Code",
    icon: <Code className="h-4 w-4" />,
    isActive: (editor) => editor?.isActive("code") ?? false,
    action: (editor) => editor?.chain().focus().toggleCode().run(),
  },
];

interface NovelTextButtonsProps {
  className?: string;
}

/**
 * Text formatting buttons for the bubble menu
 * Includes Bold, Italic, Strikethrough, and Code
 */
export function NovelTextButtons({ className }: NovelTextButtonsProps) {
  const { editor } = useEditor();
  // Names of the active marks, re-read on every transaction so the toggles
  // follow the selection and their own clicks.
  const activeMarks = useEditorSelector(
    editor,
    (current) =>
      TEXT_BUTTONS.filter((button) => button.isActive(current))
        .map((button) => button.name)
        .join(","),
    ""
  );

  if (!editor) {
    return null;
  }

  return (
    <div className={cn("flex items-center", className)}>
      {TEXT_BUTTONS.map((button) => (
        <EditorBubbleItem
          key={button.name}
          onSelect={() => button.action(editor)}
        >
          <Toggle
            aria-label={button.name}
            className="rounded-none border-none"
            pressed={activeMarks.split(",").includes(button.name)}
            size="sm"
          >
            {button.icon}
          </Toggle>
        </EditorBubbleItem>
      ))}
    </div>
  );
}
