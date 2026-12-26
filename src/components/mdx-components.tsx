import { conceptsMdxComponents } from "@concepts-run/kit/ui";
import { manimMdxComponents } from "@concepts-run/manim/react";

/**
 * Custom MDX components available inside `content/posts/*.mdx`.
 * Add site-specific interactive sandboxes or visualizers here.
 */
export const mdxComponents = {
  ...conceptsMdxComponents,
  ...manimMdxComponents,
};
