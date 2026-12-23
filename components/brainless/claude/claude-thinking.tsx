import { cn } from "@/lib/utils";

/**
 * ClaudeThinking — Claude Code's "working" line.
 *
 * A pulsing sparkle glyph, a whimsical verb, and an elapsed / interrupt hint.
 * The verb carries Claude's understated shimmer: a lighter highlight drifts
 * across the terracotta word like a gradient wave (background-clip: text, so
 * the DOM text stays selectable). All motion is CSS (keyframes in
 * app/globals.css), so the line never re-renders; the counters are a still
 * frame. Decorative: the caller hides it from assistive tech.
 */
// Captured cycle from claude/thinking frames, started at ✳ so the reduced-motion
// still frame shows the full sparkle: ✳ ✶ ✻ ✽ ✻ ✶ ✳ ✢ · ✢
const GLYPHS = ["✳", "✶", "✻", "✽", "✻", "✶", "✳", "✢", "·", "✢"];

// Tailwind needs literal class names, so the verb's classes spell these out.
const CLAUDE = "#cd694a"; // terracotta base
// HILITE #e79475: the highlight the wave carries
const DIM = "#7d7d7d";

export function ClaudeThinking({
  running = true,
  verb = "Thinking",
  seconds = 12,
  showTokens = true,
  className,
}: {
  running?: boolean;
  verb?: string;
  seconds?: number;
  showTokens?: boolean;
  className?: string;
}) {
  if (!running) return null;

  const tokens = showTokens ? ` · ↑ ${seconds * 137} tokens` : "";

  return (
    <div className={cn("flex items-center gap-2 font-mono text-[13px]", className)}>
      {/* One line tall; the strip of glyphs steps up through it (110ms a frame). */}
      <span aria-hidden className="inline-block h-[1lh] w-[1ch] overflow-hidden" style={{ color: CLAUDE }}>
        <span className="flex flex-col animate-[cw-glyph_1.1s_steps(10)_infinite] motion-reduce:animate-none">
          {GLYPHS.map((glyph, i) => (
            <span key={i}>{glyph}</span>
          ))}
        </span>
      </span>
      {/* Gradient stops: CLAUDE 43%, HILITE 50%, CLAUDE 57%. */}
      <span className="bg-[linear-gradient(100deg,#cd694a_43%,#e79475_50%,#cd694a_57%)] bg-[length:200%_100%] bg-clip-text text-transparent animate-[cw-shine_2.8s_linear_infinite] motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-[#cd694a]">
        {verb}…
      </span>
      <span style={{ color: DIM }}>
        ({seconds}s{tokens} · esc to interrupt)
      </span>
    </div>
  );
}
