import { describe, expect, it } from "vite-plus/test";
import { contentToHtmlRecursive } from "@/lib/blog-utils";

describe("contentToHtmlRecursive", () => {
  it("renders a post heading as h2 so the page title stays the only h1", () => {
    const html = contentToHtmlRecursive({
      type: "heading",
      attrs: { level: 1 },
      content: [{ type: "text", text: "Judul bagian" }],
    });

    expect(html).toBe("<h2>Judul bagian</h2>");
  });

  it("keeps width and height when the image node has them", () => {
    const html = contentToHtmlRecursive({
      type: "image",
      attrs: {
        src: "https://img.example.com/a.webp",
        alt: "Diagram arsitektur",
        width: 800,
        height: 450,
      },
    });

    expect(html).toContain('alt="Diagram arsitektur"');
    expect(html).toContain('width="800"');
    expect(html).toContain('height="450"');
  });

  it("escapes text so literal markup in a code block is shown, not parsed", () => {
    const html = contentToHtmlRecursive({
      type: "codeBlock",
      content: [{ type: "text", text: '<div class="x">a & b</div>' }],
    });

    expect(html).toBe(
      "<pre><code>&lt;div class=&quot;x&quot;&gt;a &amp; b&lt;/div&gt;</code></pre>"
    );
  });

  it("escapes attribute values so they cannot break out of the attribute", () => {
    const image = contentToHtmlRecursive({
      type: "image",
      attrs: {
        src: 'https://img.example.com/a.webp" onerror="x',
        alt: '"><b>',
      },
    });
    const link = contentToHtmlRecursive({
      type: "text",
      text: "tautan",
      marks: [{ type: "link", attrs: { href: 'https://a.example/"><b>' } }],
    });

    expect(image).toContain(
      'src="https://img.example.com/a.webp&quot; onerror=&quot;x"'
    );
    expect(image).toContain('alt="&quot;&gt;&lt;b&gt;"');
    expect(image).not.toContain("<b>");
    expect(link).toContain('href="https://a.example/&quot;&gt;&lt;b&gt;"');
  });
});
