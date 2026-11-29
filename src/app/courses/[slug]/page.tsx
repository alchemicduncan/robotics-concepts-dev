import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ArrowRight, FileCode2, Sparkles } from "lucide-react";
import { COURSES, getCourseBySlug } from "@/data/curriculum";
import { SandboxHost } from "@/components/SandboxHost";
import { CourseProgressBar } from "@/components/CourseProgressBar";
import { absoluteUrl, markdownAlternates } from "@/lib/site";

export function generateStaticParams() {
  return COURSES.map((course) => ({ slug: course.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) return { title: "Course not found" };
  return {
    title: `Course ${course.number}: ${course.shortTitle}`,
    description: course.coreFocus,
    alternates: markdownAlternates(`/courses/${course.slug}.md`),
  };
}

export default function CourseDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 text-sm text-[var(--ink-muted)]">
          Loading course…
        </div>
      }
    >
      <CourseDetailContent params={params} />
    </Suspense>
  );
}

async function CourseDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const course = getCourseBySlug(slug);
  if (!course) notFound();

  const prevCourse = COURSES.find((c) => c.number === course.number - 1);
  const nextCourse = COURSES.find((c) => c.number === course.number + 1);

  const courseJsonLd = {
    "@context": "https://schema.org",
    "@type": "Course",
    name: `Course ${course.number}: ${course.title}`,
    description: course.coreFocus,
    url: absoluteUrl(`/courses/${course.slug}/`),
    provider: {
      "@type": "Organization",
      name: "Robotics Concepts",
    },
    hasPart: course.modules.map((m) => ({
      "@type": "LearningResource",
      name: `${course.number}.${m.number} ${m.title}`,
      description: m.summary,
      url: absoluteUrl(`/courses/${course.slug}/${m.slug}/`),
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(courseJsonLd) }}
      />
      <Link
        href="/courses"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Back to full curriculum
      </Link>

      {/* Course Header */}
      <header className="mt-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-8 shadow-xs">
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
          <span className="font-mono text-xs text-[var(--ink-muted)]">
            {course.modules.length} modules · {course.sandboxes.length}{" "}
            sandboxes · {course.estimatedHours}
          </span>
        </div>

        <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-4xl">
          {course.title}
        </h1>

        <p className="mt-4 max-w-3xl text-base leading-relaxed text-[var(--ink-secondary)]">
          {course.coreFocus}
        </p>

        <div className="mt-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-4">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
            <Sparkles
              className="h-3.5 w-3.5 text-[var(--brand-accent)]"
              aria-hidden="true"
            />
            Why it matters today
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {course.whyItMatters}
          </p>
        </div>

        <div className="mt-6 space-y-5">
          <div className="max-w-md">
            <CourseProgressBar courseSlug={course.slug} courseTitle={course.title} />
          </div>
          <Link
            href={`/courses/${course.slug}/${course.modules[0].slug}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-white shadow-xs hover:opacity-90"
          >
            Start Module {course.number}.1: {course.modules[0].title}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </header>

      {/* Modules List */}
      <section aria-labelledby="modules-heading" className="mt-12">
        <h2
          id="modules-heading"
          className="text-xl font-bold tracking-tight text-[var(--ink-primary)]"
        >
          Course modules
        </h2>
        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {course.modules.map((mod) => (
            <Link
              key={mod.id}
              href={`/courses/${course.slug}/${mod.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 transition-colors hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-[var(--ink-muted)]">
                    MODULE {course.number}.{mod.number}
                  </span>
                  <ArrowRight
                    className="h-4 w-4 text-[var(--ink-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--brand-accent)]"
                    aria-hidden="true"
                  />
                </div>
                <h3 className="mt-1.5 text-base font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-accent)]">
                  {mod.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {mod.summary}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-1.5 pt-3 border-t border-[var(--border-subtle)]">
                {mod.companionNotebook && (
                  <span className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    <FileCode2 className="h-3 w-3" aria-hidden="true" />
                    Python notebook
                  </span>
                )}
                {mod.keyConcepts.map((concept) => (
                  <span
                    key={concept}
                    className="rounded-md bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                  >
                    {concept}
                  </span>
                ))}
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Interactive Sandboxes */}
      <section aria-labelledby="sandboxes-heading" className="mt-14 space-y-6">
        <div>
          <h2
            id="sandboxes-heading"
            className="text-xl font-bold tracking-tight text-[var(--ink-primary)]"
          >
            Interactive sandboxes in Course {course.number}
          </h2>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Every sandbox mounts through{" "}
            <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
              SandboxHost
            </code>{" "}
            so native Canvas widgets, reactive marimo notebooks, and 3D/WASM
            simulators share the same lesson layout.
          </p>
        </div>

        <div className="space-y-6">
          {course.sandboxes.map((sandbox) => (
            <SandboxHost key={sandbox.id} sandbox={sandbox} />
          ))}
        </div>
      </section>

      {/* Course Sequence Navigation */}
      <nav
        aria-label="Course sequence"
        className="mt-14 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6"
      >
        {prevCourse ? (
          <Link
            href={`/courses/${prevCourse.slug}`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Course {prevCourse.number}: {prevCourse.shortTitle}
          </Link>
        ) : (
          <span />
        )}

        {nextCourse && (
          <Link
            href={`/courses/${nextCourse.slug}`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
          >
            Course {nextCourse.number}: {nextCourse.shortTitle}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        )}
      </nav>
    </div>
  );
}
