"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Search } from "lucide-react";
import { COURSES, getAllSandboxes } from "@/data/curriculum";
import { SandboxHost } from "@/components/SandboxHost";

export function SandboxDirectoryClient() {
  const allSandboxes = useMemo(() => getAllSandboxes(), []);
  const [courseFilter, setCourseFilter] = useState<number | "all">("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSandboxes.filter((sb) => {
      if (courseFilter !== "all" && sb.courseNumber !== courseFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        sb.title,
        sb.shortTitle,
        sb.description,
        ...sb.controls,
        ...sb.outputs,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [allSandboxes, courseFilter, query]);

  return (
    <div className="mt-8 space-y-6">
      {/* Topic & Keyword Search Landmark (per modern-web-guidance: html) */}
      <search
        aria-label="Filter interactive sandboxes by course or topic"
        className="space-y-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4"
      >
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by course topic"
        >
          <button
            type="button"
            onClick={() => setCourseFilter("all")}
            aria-pressed={courseFilter === "all"}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
              courseFilter === "all"
                ? "bg-[var(--brand-accent)] text-white"
                : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
            }`}
          >
            All 6 courses
          </button>
          {COURSES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCourseFilter(c.number)}
              aria-pressed={courseFilter === c.number}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                courseFilter === c.number
                  ? "bg-[var(--brand-accent)] text-white"
                  : "bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              {c.number} · {c.shortTitle}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <label htmlFor="sandbox-topic-search" className="visually-hidden">
              Search sandboxes by concept (for example: IK, PID, Kalman, A*, reward)
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--ink-muted)]"
            />
            <input
              id="sandbox-topic-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search concepts (e.g., frames, IK, A*, PID, Kalman, reward)…"
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] py-1.5 pl-8 pr-3 text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)]"
            />
          </div>

          <p className="text-xs text-[var(--ink-muted)]" role="status" aria-live="polite">
            Showing{" "}
            <strong className="text-[var(--ink-primary)]">
              {filtered.length}
            </strong>{" "}
            of {allSandboxes.length} interactive labs
          </p>
        </div>
      </search>

      {/* Sandbox List */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-8 text-center text-sm text-[var(--ink-secondary)]">
          No interactive labs matched{" "}
          <strong className="text-[var(--ink-primary)]">&ldquo;{query}&rdquo;</strong>.{" "}
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCourseFilter("all");
            }}
            className="font-medium text-[var(--brand-accent)] underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="space-y-8">
          {filtered.map((sb) => {
            const course = COURSES.find((c) => c.number === sb.courseNumber);
            const mod = course?.modules.find(
              (m) => m.number === sb.moduleNumber
            );
            const lessonHref =
              course && mod
                ? `/courses/${course.slug}/${mod.slug}`
                : `/courses/${sb.courseSlug}`;

            return (
              <div key={sb.id} className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-muted)]">
                  <span className="font-mono">
                    Course 0{sb.courseNumber} · Module {sb.courseNumber}.
                    {sb.moduleNumber}
                  </span>
                  <Link
                    href={lessonHref}
                    className="inline-flex items-center gap-1 font-medium text-[var(--brand-accent)] hover:underline"
                  >
                    Read full lesson &amp; analogies
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
                <SandboxHost sandbox={sb} showDescription />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
