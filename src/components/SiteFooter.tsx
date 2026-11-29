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
              An interactive guide to building spatial and physical robotics
              intuition right in the browser — connecting classical geometry and
              control to modern simulation and robot learning.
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
              Platform Architecture
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ink-secondary)]">
              Built as a Next.js + Tailwind shell designed to host heterogeneous
              interactive runtimes: native Canvas/SVG widgets, reactive{" "}
              <span className="font-mono text-xs text-[var(--ink-primary)]">
                marimo
              </span>{" "}
              Python/WASM notebooks, Three.js 3D inspectors, and MuJoCo WASM
              labs.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href="/sandboxes"
                className="inline-flex items-center rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                Browse all sandboxes →
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[var(--border-subtle)] pt-6 text-xs text-[var(--ink-muted)] sm:flex-row">
          <p>Robotics Concepts · Curriculum Framework Mockup</p>
          <p>Designed for visual-first robotics intuition</p>
        </div>
      </div>
    </footer>
  );
}
