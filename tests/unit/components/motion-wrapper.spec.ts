import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vite-plus/test";
import {
  ScaleIn,
  ScrollReveal,
  StaggerContainer,
  StaggerItem,
} from "@/components/ui/motion-wrapper";

const HIDDEN_INLINE = /opacity:\s*0|transform:/u;

// The server HTML is what shows before (and without) JS. Entrances must be CSS
// animations that end visible, never inline styles that wait for hydration.
describe("motion-wrapper SSR markup", () => {
  it.each([
    [
      "ScrollReveal",
      // biome-ignore lint/correctness/noChildrenProp: createElement's types need children in props for a required-children component (.ts spec, no JSX)
      createElement(ScrollReveal, { delay: 0.2, children: "content" }),
    ],
    ["ScaleIn", createElement(ScaleIn, null, "content")],
    [
      "StaggerContainer/StaggerItem",
      createElement(
        StaggerContainer,
        null,
        createElement(StaggerItem, null, "content")
      ),
    ],
  ])("%s does not hide its content inline", (_name, element) => {
    const html = renderToString(element);
    expect(html).toContain("content");
    expect(html).toContain("animate-in");
    expect(html).toContain("motion-reduce:animate-none");
    expect(html).not.toMatch(HIDDEN_INLINE);
  });
});
