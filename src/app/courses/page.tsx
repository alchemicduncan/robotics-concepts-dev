import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { COURSES, TOTAL_MODULES, TOTAL_SANDBOXES } from "@/data/curriculum";
import { CourseProgressBar } from "@/components/CourseProgressBar";
import { markdownAlternates } from "@/lib/site";

export const metadata: Metadata = {
  title: "Curriculum",
  description: `All ${COURSES.length} beginner-friendly courses, ${TOTAL_MODULES} modules, and ${TOTAL_SANDBOXES} interactive browser labs for Robotics Concepts.`,
  alternates: markdownAlternates("/courses.md"),
};

export default function CoursesIndexPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
      <div className="max-w-3xl space-y-3">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
          Foundational Curriculum
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          Six courses from coordinate frames to embodied AI
        </h1>
        <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
          {COURSES.length} courses · {TOTAL_MODULES} step-by-step modules ·{" "}
          {TOTAL_SANDBOXES} interactive browser labs &amp; {TOTAL_MODULES}{" "}
          companion Python notebooks. Written for software engineers and newer
          coders (Python / TypeScript) — every new term and math symbol is
          defined in plain English right where you meet it.
        </p>
      </div>

      <div className="mt-10 space-y-8">
        {COURSES.map((course) => (
          <section
            key={course.id}
            aria-labelledby={`course-${course.number}-heading`}
            className="overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] shadow-xs"
          >
            <div className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span
                  className="inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-wider"
                  style={{ color: course.accentHex }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: course.accentHex }}
                    aria-hidden="true"
                  />
                  Course 0{course.number} · {course.accentLabel}
                </span>
                <Link
                  href={`/courses/${course.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1.5 text-xs font-semibold text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
                >
                  Course overview
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <h2
                id={`course-${course.number}-heading`}
                className="mt-2 text-xl font-bold text-[var(--ink-primary)] sm:text-2xl"
              >
                <Link
                  href={`/courses/${course.slug}`}
                  className="hover:text-[var(--brand-accent)]"
                >
                  {course.title}
                </Link>
              </h2>

              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[var(--ink-secondary)]">
                {course.coreFocus}
              </p>

              <p className="mt-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                <strong className="text-[var(--ink-primary)]">
                  Why it matters in practice:
                </strong>{" "}
                {course.whyItMatters}
              </p>

              <div className="mt-4 max-w-md">
                <CourseProgressBar
                  courseSlug={course.slug}
                  courseTitle={course.title}
                  compact
                />
              </div>
            </div>

            <div className="grid gap-6 p-6 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Modules ({course.modules.length})
                </h3>
                <ol className="mt-3 divide-y divide-[var(--border-subtle)] rounded-xl border border-[var(--border-subtle)]">
                  {course.modules.map((mod) => (
                    <li key={mod.id}>
                      <Link
                        href={`/courses/${course.slug}/${mod.slug}`}
                        className="group flex items-start justify-between gap-4 p-3.5 transition-colors hover:bg-[var(--surface-subtle)]/50"
                      >
                        <div className="space-y-1">
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono text-xs text-[var(--ink-muted)]">
                              {course.number}.{mod.number}
                            </span>
                            <span className="text-sm font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-accent)]">
                              {mod.title}
                            </span>
                          </div>
                          <p className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                            {mod.summary}
                          </p>
                        </div>
                        <ArrowRight
                          className="mt-1 h-4 w-4 shrink-0 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--brand-accent)]"
                          aria-hidden="true"
                        />
                      </Link>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="lg:col-span-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                  Interactive Labs ({course.sandboxes.length})
                </h3>
                <div className="mt-3 space-y-3">
                  {course.sandboxes.map((sb) => {
                    const mod = course.modules.find(
                      (m) => m.number === sb.moduleNumber
                    );
                    const href = mod
                      ? `/courses/${course.slug}/${mod.slug}`
                      : `/courses/${course.slug}`;
                    return (
                      <Link
                        key={sb.id}
                        href={href}
                        className="block rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/50 p-3.5 transition-colors hover:border-[var(--border-strong)]"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:text-blue-300">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                            />
                            Interactive Lab
                          </span>
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            Mod {course.number}.{sb.moduleNumber}
                          </span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-[var(--ink-primary)]">
                          {sb.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--ink-secondary)]">
                          {sb.description}
                        </p>
                      </Link>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
