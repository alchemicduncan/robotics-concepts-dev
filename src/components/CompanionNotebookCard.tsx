"use client";

import { useState } from "react";
import {
  Check,
  ChevronDown,
  Copy,
  Download,
  ExternalLink,
  FileCode2,
  Terminal,
} from "lucide-react";
import type { CompanionNotebookSpec } from "@/data/curriculum";
import { getNotebookLinks } from "@/lib/notebooks";
import { InlineFormattedText } from "./InlineFormattedText";

export function CompanionNotebookCard({
  notebook,
}: {
  notebook: CompanionNotebookSpec;
}) {
  const links = getNotebookLinks(notebook.pyPath, notebook.ipynbPath);
  const [copied, setCopied] = useState(false);

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(links.localCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API may be blocked in some contexts
    }
  };

  return (
    <section
      aria-labelledby="companion-notebook-heading"
      className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-5 py-3">
        <div className="flex items-center gap-2">
          <FileCode2
            className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <h2
            id="companion-notebook-heading"
            className="text-sm font-semibold text-[var(--ink-primary)]"
          >
            Hands-On Python Notebook
          </h2>
        </div>
        <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
          Pure Python + NumPy · Zero setup
        </span>
      </div>

      <div className="p-5 space-y-5">
        <div className="space-y-1.5">
          <h3 className="text-base font-semibold text-[var(--ink-primary)]">
            {notebook.title}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
            <InlineFormattedText text={notebook.summary} />
          </p>
        </div>

        {/* Try this on your own exercises */}
        <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
            Guided exercises inside the notebook
          </p>
          <ul className="space-y-1.5 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
            {notebook.exercises.map((ex) => (
              <li key={ex} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-500"
                />
                <span>
                  <InlineFormattedText text={ex} />
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* Clear Beginner-Friendly Launch Options */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={links.molabWasmUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-emerald-700 sm:text-sm"
            >
              <span>Run in Browser (Instant, No Install)</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>

            <a
              href={links.colabUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-amber-500/35 bg-amber-500/10 px-4 py-2.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-500/20 dark:text-amber-300 sm:text-sm"
            >
              <span>Open in Google Colab</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="text-xs leading-relaxed text-[var(--ink-muted)]">
            <strong className="text-[var(--ink-secondary)]">
              New to Python notebooks?
            </strong>{" "}
            Click <strong>Run in Browser</strong> to open an interactive{" "}
            <code>marimo</code> notebook directly in a new tab (sliders update
            charts automatically), or choose <strong>Google Colab</strong> to
            step through cells one by one with <code>Shift + Enter</code>.
          </p>

          {/* Secondary options neatly tucked into a native <details> disclosure */}
          <div className="course-accordion">
            <details className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50">
              <summary className="flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]">
                <ChevronDown
                  className="accordion-chevron h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                  aria-hidden="true"
                />
                <span>
                  More ways to run (Cloud VM, local terminal command, or file
                  downloads)
                </span>
              </summary>
              <div className="border-t border-[var(--border-subtle)] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={links.molabCloudUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  >
                    <span>Open in molab (Cloud VM)</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                  <a
                    href={links.downloadPyUrl}
                    download
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download .py
                  </a>
                  <a
                    href={links.downloadIpynbUrl}
                    download
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Download .ipynb
                  </a>
                </div>

                <div className="space-y-1.5">
                  <p className="text-xs text-[var(--ink-muted)]">
                    Run locally from a cloned repo if you have{" "}
                    <a
                      href="https://docs.astral.sh/uv/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-[var(--ink-primary)]"
                    >
                      uv
                    </a>{" "}
                    installed (automatically creates an isolated Python
                    environment):
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-code)] px-3 py-2">
                    <div className="flex items-center gap-2 overflow-x-auto font-mono text-xs text-[var(--ink-secondary)]">
                      <Terminal
                        className="h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                        aria-hidden="true"
                      />
                      <code className="whitespace-nowrap">
                        {links.localCommand}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyCommand}
                      className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                    >
                      {copied ? (
                        <>
                          <Check
                            className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                            aria-hidden="true"
                          />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <span role="status" aria-live="polite" className="visually-hidden">
                      {copied ? "CLI command copied to clipboard" : ""}
                    </span>
                  </div>
                </div>
              </div>
            </details>
          </div>
        </div>
      </div>
    </section>
  );
}
