import { Fragment } from "react";

/**
 * Lightweight inline formatter for lesson prose, bullets, and quiz options.
 * Converts `inline code` into semantic <code> elements and **bold** into <strong>
 * without pulling in a client-side Markdown parser.
 */
export function InlineFormattedText({ text }: { text: string }) {
  const tokens = text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);

  return (
    <>
      {tokens.map((token, idx) => {
        if (!token) return null;

        if (token.startsWith("`") && token.endsWith("`") && token.length >= 2) {
          return (
            <code
              key={idx}
              className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-[0.88em] font-medium text-[var(--ink-primary)]"
            >
              {token.slice(1, -1)}
            </code>
          );
        }

        if (
          token.startsWith("**") &&
          token.endsWith("**") &&
          token.length >= 4
        ) {
          return (
            <strong key={idx} className="font-semibold text-[var(--ink-primary)]">
              {token.slice(2, -2)}
            </strong>
          );
        }

        return <Fragment key={idx}>{token}</Fragment>;
      })}
    </>
  );
}
