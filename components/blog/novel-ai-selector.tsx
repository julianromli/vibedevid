import { useCompletion } from "@ai-sdk/react";
import {
  Check,
  ChevronDown,
  Loader2,
  RefreshCcw,
  Sparkles,
  X,
} from "lucide-react";
import { EditorBubbleItem, useEditor } from "novel";
import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface AICommand {
  icon?: React.ReactNode;
  name: string;
  prompt: string;
}

const AI_COMMANDS: AICommand[] = [
  {
    name: "Improve writing",
    prompt:
      "Improve the following text. Make it clearer, more engaging, and better structured while maintaining the original meaning:",
  },
  {
    name: "Fix grammar",
    prompt:
      "Fix any grammar, spelling, and punctuation errors in the following text. Only fix errors, do not change the meaning or style:",
  },
  {
    name: "Make shorter",
    prompt:
      "Make the following text shorter and more concise while keeping the key information and meaning:",
  },
  {
    name: "Make longer",
    prompt:
      "Expand the following text with more details, examples, or explanations while maintaining the same tone and style:",
  },
  {
    name: "Translate to English",
    prompt:
      "Translate the following text to English. Maintain the original tone and meaning:",
  },
];

const GENERIC_AI_ERROR =
  "AI couldn't write a suggestion right now. Please try again in a moment.";

/**
 * The completion endpoint answers errors with `{ error }` JSON (not signed in,
 * suspended, rate limited); show that text, and a plain sentence for anything
 * else (network failure, an unexpected body).
 */
function aiErrorMessage(error: Error): string {
  try {
    const body: unknown = JSON.parse(error.message);
    if (
      body &&
      typeof body === "object" &&
      "error" in body &&
      typeof body.error === "string" &&
      body.error
    ) {
      return body.error;
    }
  } catch {
    // Not JSON: fall through to the generic message.
  }
  return GENERIC_AI_ERROR;
}

interface AIResponsePanelProps {
  error: string | null;
  isLoading: boolean;
  onAccept: () => void;
  onReject: () => void;
  onRetry: () => void;
  response: string;
}

function AIResponsePanel({
  error,
  response,
  isLoading,
  onAccept,
  onReject,
  onRetry,
}: AIResponsePanelProps) {
  return (
    // w-0 + min-w-full: span the toolbar's width without letting a long
    // completion widen the bubble.
    <div className="border-muted flex w-0 min-w-full flex-col gap-2 border-t p-2">
      <div
        aria-live="polite"
        className="bg-muted/50 max-h-32 overflow-y-auto rounded p-2 text-sm"
      >
        {isLoading ? (
          <div className="text-muted-foreground flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>Generating...</span>
          </div>
        ) : null}
        {!isLoading && error ? (
          <p className="text-destructive" role="alert">
            {error}
          </p>
        ) : null}
        {isLoading || error ? null : (
          <p className="whitespace-pre-wrap">{response}</p>
        )}
      </div>
      {!isLoading && (error || response) ? (
        <div className="flex items-center gap-1">
          {error ? null : (
            <Button
              className="h-7 gap-1 px-2 text-xs"
              onClick={onAccept}
              size="sm"
              variant="ghost"
            >
              <Check className="h-3 w-3" />
              Accept
            </Button>
          )}
          <Button
            className="h-7 gap-1 px-2 text-xs"
            onClick={onReject}
            size="sm"
            variant="ghost"
          >
            <X className="h-3 w-3" />
            {error ? "Dismiss" : "Reject"}
          </Button>
          <Button
            className="h-7 gap-1 px-2 text-xs"
            onClick={onRetry}
            size="sm"
            variant="ghost"
          >
            <RefreshCcw className="h-3 w-3" />
            Retry
          </Button>
        </div>
      ) : null}
    </div>
  );
}

interface NovelAISelectorProps {
  /**
   * Element below the toolbar row that the response panel renders into, so
   * the panel stacks under the whole toolbar instead of beside it.
   */
  panelContainer: HTMLElement | null;
}

export function NovelAISelector({ panelContainer }: NovelAISelectorProps) {
  const { editor } = useEditor();
  const [isOpen, setIsOpen] = useState(false);
  const [showResponse, setShowResponse] = useState(false);
  const [selectedText, setSelectedText] = useState("");
  const [lastCommand, setLastCommand] = useState<AICommand | null>(null);
  // Container ref to render dropdown within bubble menu
  const containerRef = useRef<HTMLDivElement>(null);

  const { completion, error, isLoading, complete, setCompletion } =
    useCompletion({
      api: "/api/ai/completion",
      streamProtocol: "text",
      onFinish: () => {
        setShowResponse(true);
      },
      onError: (completionError) => {
        console.error("[AI Selector] onError:", completionError);
        setShowResponse(true);
      },
    });

  const handleCommand = useCallback(
    async (command: AICommand) => {
      if (!editor) {
        return;
      }

      const { from, to } = editor.state.selection;
      const text = editor.state.doc.textBetween(from, to, " ");

      if (!text.trim()) {
        return;
      }

      setSelectedText(text);
      setLastCommand(command);
      setIsOpen(false);
      setShowResponse(true);
      setCompletion("");

      await complete(`${command.prompt}\n\n${text}`);
    },
    [editor, complete, setCompletion]
  );

  const handleAccept = useCallback(() => {
    if (!(editor && completion)) {
      return;
    }

    const { from, to } = editor.state.selection;

    editor
      .chain()
      .focus()
      .deleteRange({ from, to })
      .insertContent(completion)
      .run();

    setShowResponse(false);
    setCompletion("");
  }, [editor, completion, setCompletion]);

  const handleReject = useCallback(() => {
    setShowResponse(false);
    setCompletion("");
  }, [setCompletion]);

  const handleRetry = useCallback(async () => {
    if (!(lastCommand && selectedText)) {
      return;
    }

    setCompletion("");
    await complete(`${lastCommand.prompt}\n\n${selectedText}`);
  }, [lastCommand, selectedText, complete, setCompletion]);

  if (!editor) {
    return null;
  }

  return (
    <div className="relative flex flex-col" ref={containerRef}>
      <div className="flex items-center">
        <DropdownMenu onOpenChange={setIsOpen} open={isOpen}>
          <DropdownMenuTrigger asChild>
            <EditorBubbleItem
              onSelect={() => {
                setIsOpen(!isOpen);
              }}
            >
              <Button
                className={cn(
                  "h-8 gap-1 rounded-none border-none px-2 text-purple-500",
                  isOpen && "bg-accent"
                )}
                size="sm"
                variant="ghost"
              >
                <Sparkles className="h-4 w-4" />
                <span className="text-xs">Ask AI</span>
                <ChevronDown className="h-3 w-3" />
              </Button>
            </EditorBubbleItem>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="z-[99999] w-48"
            container={containerRef.current}
            onCloseAutoFocus={(e) => e.preventDefault()}
            side="bottom"
            sideOffset={4}
          >
            {AI_COMMANDS.map((command) => (
              <DropdownMenuItem
                className="cursor-pointer"
                key={command.name}
                onSelect={() => handleCommand(command)}
              >
                {command.name}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      {showResponse && panelContainer
        ? createPortal(
            <AIResponsePanel
              error={error ? aiErrorMessage(error) : null}
              isLoading={isLoading}
              onAccept={handleAccept}
              onReject={handleReject}
              onRetry={handleRetry}
              response={completion}
            />,
            panelContainer
          )
        : null}
    </div>
  );
}
