import { createFileRoute } from "@tanstack/react-router";
import { streamText } from "ai";
import { getAIModel } from "@/lib/ai/openrouter";
import { mutationBlockReason } from "@/lib/server/account-status";
import { getServerSession } from "@/lib/server/auth";
import { consumeRateLimit } from "@/lib/server/rate-limit";

const MAX_PROMPT_CHARS = 8000;
const AI_REQUESTS_PER_HOUR = 30;

export const Route = createFileRoute("/api/ai/completion")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const session = await getServerSession();
          if (!session?.user) {
            return Response.json(
              { error: "You must be logged in" },
              { status: 401 }
            );
          }

          const blocked = await mutationBlockReason(session.user.id);
          if (blocked) {
            return Response.json({ error: blocked }, { status: 403 });
          }

          let prompt: unknown;
          try {
            ({ prompt } = await request.json());
          } catch {
            return Response.json({ error: "Invalid JSON" }, { status: 400 });
          }

          if (
            !prompt ||
            typeof prompt !== "string" ||
            prompt.length > MAX_PROMPT_CHARS
          ) {
            return Response.json({ error: "Invalid prompt" }, { status: 400 });
          }

          const allowed = await consumeRateLimit(
            `ai-completion:${session.user.id}`,
            AI_REQUESTS_PER_HOUR,
            60 * 60 * 1000
          );
          if (!allowed) {
            return Response.json(
              { error: "Too many AI requests. Try again later." },
              { status: 429 }
            );
          }

          const result = streamText({
            model: getAIModel(),
            messages: [
              {
                role: "system",
                content: `You are an AI writing assistant that continues existing text based on context.
Give more weight to the later characters than the beginning ones.
Limit your response to no more than 200 characters.
Construct complete sentences.
Use Markdown formatting when appropriate.`,
              },
              {
                role: "user",
                content: prompt,
              },
            ],
            temperature: 0.7,
            maxOutputTokens: 200,
          });

          return result.toTextStreamResponse();
        } catch (error) {
          console.error("AI completion error:", error);
          return Response.json(
            {
              error:
                "AI couldn't write a suggestion right now. Please try again in a moment.",
            },
            { status: 500 }
          );
        }
      },
    },
  },
});
