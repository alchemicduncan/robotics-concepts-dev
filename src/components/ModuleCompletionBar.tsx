"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Circle } from "lucide-react";
import { useProgress } from "./ProgressProvider";

export function ModuleCompletionBar({
  moduleId,
  courseSlug,
  moduleSlug,
  moduleTitle,
}: {
  moduleId: string;
  courseSlug: string;
  moduleSlug: string;
  moduleTitle: string;
}) {
  const { hydrated, isModuleComplete, toggleModuleComplete, markVisited } =
    useProgress();
  const [statusMessage, setStatusMessage] = useState("");

  useEffect(() => {
    markVisited({
      courseSlug,
      moduleSlug,
      title: moduleTitle,
    });
  }, [courseSlug, moduleSlug, moduleTitle, markVisited]);

  const completed = hydrated && isModuleComplete(moduleId);

  const handleToggle = () => {
    const nextState = !completed;
    toggleModuleComplete(moduleId);
    setStatusMessage(
      nextState
        ? `${moduleTitle} marked complete.`
        : `${moduleTitle} marked incomplete.`
    );
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
      <div className="space-y-0.5">
        <p className="text-sm font-semibold text-[var(--ink-primary)]">
          {completed ? "Module completed" : "Wrap up this module"}
        </p>
        <p className="text-xs text-[var(--ink-secondary)]">
          Saved automatically in your browser profile so you can pick up right
          where you left off.
        </p>
      </div>

      <div className="flex items-center gap-3">
        <span role="status" aria-live="polite" className="sr-only">
          {statusMessage}
        </span>
        <button
          type="button"
          onClick={handleToggle}
          aria-pressed={completed}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors ${
            completed
              ? "border border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
              : "bg-[var(--brand-accent)] text-white hover:opacity-90"
          }`}
        >
          {completed ? (
            <>
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>Completed</span>
            </>
          ) : (
            <>
              <Circle className="h-4 w-4" aria-hidden="true" />
              <span>Mark module complete</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
