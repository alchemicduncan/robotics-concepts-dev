import Link from "next/link";
import { COURSES } from "@/data/curriculum";

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[var(--border-subtle)] bg-[var(--surface-card)]">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 md:grid-cols-3">
          <div className="space-y-3">
            <p className="text-sm font-semibold tracking-tight text-[var(--ink-primary)]">
              Robotics Concepts
            </p>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              A beginner-friendly, interactive guide to robotics for software
              engineers and curious coders — building visual intuition first,
              defining every term in plain English, and connecting geometry and
              control to modern robot AI.
            </p>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Six-Course Path
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {COURSES.map((course) => (
                <li key={course.id}>
                  <Link
                    href={`/courses/${course.slug}`}
                    className="text-[var(--ink-secondary)] transition-colors hover:text-[var(--brand-accent)]"
                  >
                    <span className="font-mono text-xs text-[var(--ink-muted)]">
                      0{course.number}
                    </span>{" "}
                    {course.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
              Zero Setup Required
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              If you know basic Python or TypeScript, you already have
              everything you need. Every lesson pairs interactive browser labs
              with self-contained NumPy notebooks you can run right in a browser
              tab or Google Colab.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/sandboxes"
                className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                Browse all interactive labs →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row">
          <p>Robotics Concepts · Interactive Robotics Guide</p>
          <p>Visual intuition first — equations &amp; code right behind it</p>
        </div>
      </div>
    </footer>
  );
}
