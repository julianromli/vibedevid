import DOMPurify from "isomorphic-dompurify";
import { escapeHtml } from "@/lib/auth/html";

export function contentToHtml(content: Record<string, unknown>): string {
  // biome-ignore lint/suspicious/noExplicitAny: TipTap node types are dynamic and recursive by design
  const rawHtml = contentToHtmlRecursive(content as any);
  return DOMPurify.sanitize(rawHtml, {
    ALLOWED_TAGS: [
      "div",
      "img",
      "p",
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "ul",
      "ol",
      "li",
      "pre",
      "code",
      "blockquote",
      "a",
      "strong",
      "em",
      "s",
      "br",
      "hr",
      "span",
    ],
    ALLOWED_ATTR: [
      "src",
      "alt",
      "title",
      "class",
      "loading",
      "href",
      "target",
      "rel",
      "width",
      "height",
    ],
  });
}

// biome-ignore lint/suspicious/noExplicitAny: TipTap node types are dynamic and recursive by design
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: legacy recursive JSON-to-HTML serializer
export function contentToHtmlRecursive(node: any): string {
  if (typeof node === "string") {
    return escapeHtml(node);
  }
  if (!node?.type) {
    return "";
  }

  switch (node.type) {
    case "doc":
      return node.content?.map(contentToHtmlRecursive).join("") ?? "";

    case "paragraph": {
      // Check if this paragraph ONLY contains an image
      if (node.content?.length === 1 && node.content[0].type === "image") {
        return contentToHtmlRecursive(node.content[0]);
      }

      const children = node.content?.map(contentToHtmlRecursive).join("") ?? "";
      const content = children.trim() ? children : "&nbsp;";
      return `<p>${content}</p>`;
    }

    case "heading": {
      const rawLevel = Number(node.attrs?.level ?? 2);
      // The page title is the only h1. Post headings start at h2.
      const level = rawLevel <= 1 ? 2 : Math.min(rawLevel, 6);
      return `<h${level}>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</h${level}>`;
    }

    case "bulletList":
      return `<ul>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</ul>`;

    case "orderedList":
      return `<ol>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</ol>`;

    case "listItem":
      return `<li>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</li>`;

    case "codeBlock":
      return `<pre><code>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</code></pre>`;

    case "blockquote":
      return `<blockquote>${node.content?.map(contentToHtmlRecursive).join("") ?? ""}</blockquote>`;

    case "image": {
      const attrs = node.attrs || {};
      // Support multiple attribute names for the source URL
      const src = attrs.src || attrs.url || node.src || node.url || "";
      const alt = attrs.alt || node.alt || "";
      const title = attrs.title || node.title || "";
      const width = Number(attrs.width);
      const height = Number(attrs.height);
      const dimensions =
        Number.isFinite(width) &&
        width > 0 &&
        Number.isFinite(height) &&
        height > 0
          ? ` width="${width}" height="${height}"`
          : "";

      if (!src) {
        console.warn(
          "[BlogUtils] Image node missing src. Node:",
          JSON.stringify(node)
        );
        return "";
      }

      // Render as a figure-like block with consistent responsive styling
      return `
        <div class="not-prose my-10 flex flex-col items-center">
          <img
            src="${escapeHtml(String(src))}"
            alt="${escapeHtml(String(alt))}"
            title="${escapeHtml(String(title))}"${dimensions}
            class="rounded-2xl border border-border/40 shadow-xl max-w-full h-auto"
            loading="lazy"
          />
          ${alt ? `<p class="text-muted-foreground mt-4 text-center text-sm font-medium italic">${escapeHtml(String(alt))}</p>` : ""}
        </div>
      `;
    }

    case "horizontalRule":
      return "<hr />";

    case "hardBreak":
      return "<br />";

    case "text": {
      let html = escapeHtml(String(node.text ?? ""));
      if (node.marks) {
        for (const mark of node.marks) {
          switch (mark.type) {
            case "bold":
              html = `<strong>${html}</strong>`;
              break;
            case "italic":
              html = `<em>${html}</em>`;
              break;
            case "code":
              html = `<code>${html}</code>`;
              break;
            case "link":
              html = `<a href="${escapeHtml(String(mark.attrs?.href ?? ""))}" target="_blank" rel="noopener noreferrer" class="text-primary hover:underline">${html}</a>`;
              break;
            case "strike":
              html = `<s>${html}</s>`;
              break;
            default:
              break;
          }
        }
      }
      return html;
    }

    default:
      // Recursively process nodes we don't explicitly handle if they have content
      return node.content?.map(contentToHtmlRecursive).join("") ?? "";
  }
}
