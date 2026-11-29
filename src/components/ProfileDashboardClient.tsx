"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, RotateCcw, User } from "lucide-react";
import { COURSES, TOTAL_MODULES } from "@/data/curriculum";
import { useProgress } from "./ProgressProvider";

export function ProfileDashboardClient() {
  const { state, hydrated, setDisplayName, resetProgress, getCourseProgress } =
    useProgress();
  const [confirmReset, setConfirmReset] = useState(false);

  const completedCount = hydrated ? state.completedModuleIds.length : 0;
  const displayName = hydrated ? state.displayName : "";
  const lastVisited = hydrated ? state.lastVisited : null;

  return (
    <div className="mt-8 space-y-8">
      {/* Profile Identity & Overall Progress */}
      <div className="grid gap-6 md:grid-cols-12">
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 md:col-span-5 space-y-4">
          <div className="flex items-center gap-2.5 text-sm font-semibold text-[var(--ink-primary)]">
            <User className="h-4 w-4 text-[var(--brand-accent)]" aria-hidden="true" />
            <span>Learner details</span>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="learner-display-name"
              className="block text-xs font-medium text-[var(--ink-secondary)]"
            >
              Display name
            </label>
            <input
              id="learner-display-name"
              type="text"
              placeholder="e.g. Alex"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <p className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-3 text-xs leading-relaxed text-[var(--ink-secondary)]">
            Your progress is saved right in this browser via{" "}
            <code className="font-mono text-[var(--ink-primary)]">localStorage</code>{" "}
            behind a swappable <code className="font-mono text-[var(--ink-primary)]">ProgressStore</code>{" "}
            interface — ready to connect to a cloud profile on Vercel when you add auth.
          </p>
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 md:col-span-7 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[var(--ink-primary)]">
                Overall curriculum progress
              </h2>
              <span className="font-mono text-xs font-semibold text-[var(--brand-accent)]">
                {completedCount} of {TOTAL_MODULES} modules complete
              </span>
            </div>

            <progress
              className="rc-progress block h-2.5 w-full"
              max={TOTAL_MODULES}
              value={completedCount}
              aria-label={`Overall curriculum progress: ${completedCount} of ${TOTAL_MODULES} modules complete`}
            />
          </div>

          {lastVisited ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-4">
              <div className="space-y-0.5">
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--ink-muted)]">
                  Continue where you left off
                </p>
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  {lastVisited.title}
                </p>
              </div>
              <Link
                href={`/courses/${lastVisited.courseSlug}/${lastVisited.moduleSlug}`}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent)] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
              >
                Resume lesson
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-4">
              <div className="space-y-0.5">
                <p className="text-sm font-semibold text-[var(--ink-primary)]">
                  Ready to start Course 1?
                </p>
                <p className="text-xs text-[var(--ink-secondary)]">
                  Jump into Module 1.1 to explore joints, links, and degrees of freedom.
                </p>
              </div>
              <Link
                href="/courses/frames-transform-networks-kinematics/what-is-a-robot-and-kinematics"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-accent)] px-3.5 py-2 text-xs font-medium text-white hover:opacity-90"
              >
                Start Module 1.1
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
          )}
        </section>
      </div>

      {/* Per-Course Progress Cards */}
      <section aria-labelledby="course-progress-heading" className="space-y-4">
        <h2
          id="course-progress-heading"
          className="text-lg font-bold tracking-tight text-[var(--ink-primary)]"
        >
          Progress by course
        </h2>

        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {COURSES.map((course) => {
            const { completed, total } = getCourseProgress(course.slug);
            const shown = hydrated ? completed : 0;
            const isComplete = shown === total && total > 0;
            return (
              <Link
                key={course.id}
                href={`/courses/${course.slug}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-xs font-semibold"
                      style={{ color: course.accentHex }}
                    >
                      COURSE 0{course.number}
                    </span>
                    {isComplete && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Done
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-accent)]">
                    {course.title}
                  </h3>
                </div>

                <div className="mt-4 space-y-1.5">
                  <div className="flex justify-between text-xs text-[var(--ink-muted)]">
                    <span>{shown} of {total} modules</span>
                    <span className="font-mono">
                      {total > 0 ? Math.round((shown / total) * 100) : 0}%
                    </span>
                  </div>
                  <progress
                    className="rc-progress block h-1.5 w-full"
                    max={Math.max(total, 1)}
                    value={shown}
                    aria-label={`${course.shortTitle} progress`}
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Reset Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6">
        <p className="text-xs text-[var(--ink-muted)]">
          Want a clean slate? You can clear your saved local progress at any time.
        </p>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset local progress
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--ink-secondary)]">
              Clear all completed modules?
            </span>
            <button
              type="button"
              onClick={() => {
                resetProgress();
                setConfirmReset(false);
              }}
              className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700"
            >
              Confirm reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-medium text-[var(--ink-secondary)]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
