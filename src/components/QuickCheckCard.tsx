"use client";

import { useState } from "react";
import { CheckCircle2, HelpCircle, XCircle } from "lucide-react";
import type { QuickCheckQuestion } from "@/data/lessonTypes";
import { InlineFormattedText } from "./InlineFormattedText";

export function QuickCheckCard({
  question,
}: {
  question: QuickCheckQuestion;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const isCorrect = selected === question.correctIndex;

  return (
    <section
      aria-label="Check your intuition"
      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 space-y-4"
    >
      <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
        <HelpCircle className="h-4 w-4" aria-hidden="true" />
        <span>Check your intuition</span>
      </div>

      <p className="text-sm font-medium leading-relaxed text-[var(--ink-primary)]">
        <InlineFormattedText text={question.question} />
      </p>

      <div className="space-y-2">
        {question.options.map((opt, idx) => {
          const picked = selected === idx;
          const rightOption = idx === question.correctIndex;
          let btnStyle =
            "border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]";
          if (selected !== null && picked && rightOption) {
            btnStyle =
              "border-emerald-500/50 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200 font-medium";
          } else if (selected !== null && picked && !rightOption) {
            btnStyle =
              "border-red-500/50 bg-red-500/15 text-red-800 dark:text-red-200";
          } else if (selected !== null && rightOption) {
            btnStyle =
              "border-emerald-500/35 bg-emerald-500/10 text-[var(--ink-primary)]";
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              aria-pressed={picked}
              className={`flex w-full items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left text-xs transition-colors sm:text-sm ${btnStyle}`}
            >
              <span>
                <InlineFormattedText text={opt} />
              </span>
              {selected !== null && picked && rightOption && (
                <CheckCircle2
                  className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              )}
              {selected !== null && picked && !rightOption && (
                <XCircle
                  className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </div>

      {selected !== null && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-lg border px-3.5 py-2.5 text-xs leading-relaxed ${
            isCorrect
              ? "border-emerald-500/30 bg-emerald-500/10 text-[var(--ink-primary)]"
              : "border-amber-500/30 bg-amber-500/10 text-[var(--ink-primary)]"
          }`}
        >
          <strong className="mr-1">
            {isCorrect ? "Spot on." : "Not quite —"}
          </strong>
          <InlineFormattedText text={question.explanation} />
        </div>
      )}
    </section>
  );
}
