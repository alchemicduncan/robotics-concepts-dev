import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Code2,
  FileCode2,
  Sparkles,
} from "lucide-react";
import {
  COURSES,
  getModuleBySlugs,
  getSandboxById,
} from "@/data/curriculum";
import { getLessonByModuleId } from "@/data/lessons";
import type { LessonSection } from "@/data/lessonTypes";
import { SandboxHost } from "@/components/SandboxHost";
import { SidebarModuleList } from "@/components/SidebarModuleList";
import { ModuleCompletionBar } from "@/components/ModuleCompletionBar";
import { QuickCheckCard } from "@/components/QuickCheckCard";
import { CompanionNotebookCard } from "@/components/CompanionNotebookCard";
import { InlineFormattedText } from "@/components/InlineFormattedText";
import { absoluteUrl, markdownAlternates, withBasePath } from "@/lib/site";

export function generateStaticParams() {
  return COURSES.flatMap((course) =>
    course.modules.map((mod) => ({
      slug: course.slug,
      moduleSlug: mod.slug,
    }))
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; moduleSlug: string }>;
}): Promise<Metadata> {
  const { slug, moduleSlug } = await params;
  const found = getModuleBySlugs(slug, moduleSlug);
  if (!found) return { title: "Module not found" };
  return {
    title: `${found.course.number}.${found.module.number} ${found.module.title}`,
    description: found.module.summary,
    alternates: markdownAlternates(
      `/courses/${found.course.slug}/${found.module.slug}.md`
    ),
  };
}

export default function ModuleLessonPage({
  params,
}: {
  params: Promise<{ slug: string; moduleSlug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 text-sm text-[var(--ink-muted)]">
          Loading module…
        </div>
      }
    >
      <ModuleLessonContent params={params} />
    </Suspense>
  );
}

function LessonSectionBlock({
  sec,
  sectionKey,
}: {
  sec: LessonSection;
  sectionKey: string;
}) {
  const codeCaptionId = `${sectionKey}-code-caption`;
  return (
    <section className="space-y-3.5">
      <h2 className="text-xl font-bold tracking-tight text-[var(--ink-primary)]">
        <InlineFormattedText text={sec.heading} />
      </h2>
      {sec.paragraphs.map((p, idx) => (
        <p
          key={`${sectionKey}-p-${idx}`}
          className="text-base leading-relaxed text-[var(--ink-secondary)]"
        >
          <InlineFormattedText text={p} />
        </p>
      ))}
      {sec.bullets && (
        <ul className="space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4 text-sm leading-relaxed text-[var(--ink-secondary)]">
          {sec.bullets.map((b, idx) => (
            <li key={`${sectionKey}-b-${idx}`} className="flex items-start gap-2.5">
              <span
                aria-hidden="true"
                className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand-accent)]"
              />
              <span>
                <InlineFormattedText text={b} />
              </span>
            </li>
          ))}
        </ul>
      )}
      {sec.codeSnippet && (
        <figure className="overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-code)]">
          <figcaption
            id={codeCaptionId}
            className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-4 py-2 text-xs text-[var(--ink-secondary)]"
          >
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink-primary)]">
              <Code2
                className="h-3.5 w-3.5 text-[var(--brand-accent)]"
                aria-hidden="true"
              />
              <InlineFormattedText text={sec.codeSnippet.caption} />
            </span>
            <span className="rounded bg-[var(--surface-card)] px-2 py-0.5 font-mono text-[11px] uppercase tracking-wider text-[var(--ink-muted)]">
              {sec.codeSnippet.language}
            </span>
          </figcaption>
          <pre
            role="region"
            aria-labelledby={codeCaptionId}
            tabIndex={0}
            className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-[var(--ink-primary)] sm:text-[13px]"
          >
            <code>{sec.codeSnippet.code}</code>
          </pre>
        </figure>
      )}
    </section>
  );
}

async function ModuleLessonContent({
  params,
}: {
  params: Promise<{ slug: string; moduleSlug: string }>;
}) {
  const { slug, moduleSlug } = await params;
  const found = getModuleBySlugs(slug, moduleSlug);
  if (!found) notFound();

  const { course, module: mod, prevModule, nextModule } = found;
  const linkedSandbox = mod.linkedSandboxId
    ? getSandboxById(mod.linkedSandboxId)
    : undefined;
  const lesson = getLessonByModuleId(mod.id);
  const mdHref = withBasePath(`/courses/${course.slug}/${mod.slug}.md`);

  const moduleJsonLd = {
    "@context": "https://schema.org",
    "@type": "LearningResource",
    name: `${course.number}.${mod.number} ${mod.title}`,
    description: mod.summary,
    url: absoluteUrl(`/courses/${course.slug}/${mod.slug}/`),
    isPartOf: {
      "@type": "Course",
      name: `Course ${course.number}: ${course.title}`,
      url: absoluteUrl(`/courses/${course.slug}/`),
    },
    keywords: mod.keyConcepts,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(moduleJsonLd) }}
      />
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap items-center gap-2 text-xs text-[var(--ink-muted)]"
      >
        <Link href="/courses" className="hover:text-[var(--ink-primary)]">
          Curriculum
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/courses/${course.slug}`}
          className="hover:text-[var(--ink-primary)]"
        >
          Course {course.number}: {course.shortTitle}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-medium text-[var(--ink-primary)]">
          Module {course.number}.{mod.number}
        </span>
      </nav>

      <div className="mt-6 grid gap-8 lg:grid-cols-12">
        {/* Left Sidebar: Course Module Navigation */}
        <aside className="lg:col-span-3">
          <div className="sticky top-22 rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-4">
            <Link
              href={`/courses/${course.slug}`}
              className="block font-mono text-xs font-semibold uppercase tracking-wider"
              style={{ color: course.accentHex }}
            >
              Course 0{course.number}
            </Link>
            <p className="mt-1 text-sm font-semibold text-[var(--ink-primary)]">
              {course.shortTitle}
            </p>

            <nav aria-label="Course modules" className="mt-4">
              <SidebarModuleList
                courseSlug={course.slug}
                courseNumber={course.number}
                modules={course.modules}
                currentModuleId={mod.id}
              />
            </nav>
          </div>
        </aside>

        {/* Main Lesson */}
        <article className="space-y-8 lg:col-span-9">
          <header className="space-y-3 border-b border-[var(--border-subtle)] pb-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 font-mono text-xs text-[var(--ink-muted)]">
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  MODULE {course.number}.{mod.number}
                  {lesson ? ` · ${lesson.readTime.toUpperCase()}` : ""}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={mdHref}
                  type="text/markdown"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-1 font-mono text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
                >
                  View .md
                </a>
                {mod.companionNotebook && (
                  <a
                    href="#companion-notebook"
                    className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-700 transition-colors hover:bg-emerald-500/20 dark:text-emerald-300"
                  >
                    <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Jump to Python notebook ↓</span>
                  </a>
                )}
              </div>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl">
              {mod.title}
            </h1>
            <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
              <InlineFormattedText text={lesson ? lesson.intro : mod.summary} />
            </p>
          </header>

          {/* Key Concepts Card */}
          <section
            aria-labelledby="concepts-heading"
            className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5"
          >
            <h2
              id="concepts-heading"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
            >
              Core ideas covered in this module
            </h2>
            <ul className="mt-3 grid gap-2.5 sm:grid-cols-3">
              {mod.keyConcepts.map((concept) => (
                <li
                  key={concept}
                  className="flex items-start gap-2 rounded-lg bg-[var(--surface-subtle)] p-3 text-xs font-medium text-[var(--ink-primary)]"
                >
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-accent)]"
                    aria-hidden="true"
                  />
                  <span>{concept}</span>
                </li>
              ))}
            </ul>
          </section>

          {lesson ? (
            <>
              {/* Visual Intuition Sections Before Sandbox */}
              <div className="space-y-7">
                {lesson.sectionsBeforeSandbox.map((sec, idx) => (
                  <LessonSectionBlock
                    key={`${mod.id}-before-${idx}`}
                    sec={sec}
                    sectionKey={`${mod.id}-before-${idx}`}
                  />
                ))}
              </div>

              {/* Embedded Interactive Sandbox or Notebook Lab Prompt */}
              {linkedSandbox ? (
                <section aria-labelledby="sandbox-slot-heading" className="space-y-3">
                  <div className="rounded-xl border border-blue-500/25 bg-[var(--brand-accent-soft)] px-4 py-3 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm">
                    <strong className="mr-1.5 font-semibold text-[var(--brand-accent)]">
                      Try it yourself:
                    </strong>
                    <InlineFormattedText text={lesson.sandboxPrompt} />
                  </div>
                  <h2 id="sandbox-slot-heading" className="visually-hidden">
                    Interactive lab
                  </h2>
                  <SandboxHost sandbox={linkedSandbox} />
                </section>
              ) : (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs leading-relaxed text-[var(--ink-primary)] sm:text-sm">
                  <strong className="mr-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                    Hands-on Python lab:
                  </strong>
                  <InlineFormattedText text={lesson.sandboxPrompt} />{" "}
                  <a
                    href="#companion-notebook"
                    className="font-semibold text-emerald-700 underline hover:opacity-85 dark:text-emerald-300"
                  >
                    Jump to notebook ↓
                  </a>
                </div>
              )}

              {/* Deeper Walkthrough After Sandbox */}
              <div className="space-y-7">
                {lesson.sectionsAfterSandbox.map((sec, idx) => (
                  <LessonSectionBlock
                    key={`${mod.id}-after-${idx}`}
                    sec={sec}
                    sectionKey={`${mod.id}-after-${idx}`}
                  />
                ))}
              </div>

              {/* Compact Math Takeaway with Symbol-by-Symbol Decoder */}
              {lesson.mathTakeaway && (
                <section className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-code)] p-5 space-y-3">
                  <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    <InlineFormattedText text={lesson.mathTakeaway.title} />
                  </h2>
                  <p className="overflow-x-auto rounded-lg bg-[var(--surface-card)] px-3.5 py-2.5 font-mono text-xs font-semibold text-[var(--ink-primary)] sm:text-sm">
                    {lesson.mathTakeaway.formula}
                  </p>
                  <p className="text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                    <InlineFormattedText text={lesson.mathTakeaway.explanation} />
                  </p>
                  {lesson.mathTakeaway.symbolTable &&
                    lesson.mathTakeaway.symbolTable.length > 0 && (
                      <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] p-3.5">
                        <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                          Symbol decoder (plain English)
                        </p>
                        <dl className="mt-2 grid gap-2 text-xs sm:grid-cols-2">
                          {lesson.mathTakeaway.symbolTable.map((entry) => (
                            <div
                              key={entry.symbol}
                              className="flex items-baseline gap-2"
                            >
                              <dt className="shrink-0 rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono font-semibold text-[var(--ink-primary)]">
                                {entry.symbol}
                              </dt>
                              <dd className="leading-relaxed text-[var(--ink-secondary)]">
                                <InlineFormattedText text={entry.meaning} />
                              </dd>
                            </div>
                          ))}
                        </dl>
                      </div>
                    )}
                </section>
              )}

              {/* Quick Intuition Check */}
              <QuickCheckCard question={lesson.checkYourIntuition} />

              {/* Modern Robotics Connection */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70 p-4 text-xs leading-relaxed text-[var(--ink-secondary)] sm:text-sm">
                <div className="mb-1 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--ink-primary)]">
                  <Sparkles
                    className="h-3.5 w-3.5 text-[var(--brand-accent)]"
                    aria-hidden="true"
                  />
                  <span>Where you&apos;ll see this in modern robotics</span>
                </div>
                <p>
                  <InlineFormattedText text={lesson.modernRoboticsNote} />
                </p>
              </div>
            </>
          ) : null}

          {/* Companion marimo / Colab Python Notebook */}
          {mod.companionNotebook && (
            <div id="companion-notebook" className="scroll-mt-20">
              <CompanionNotebookCard notebook={mod.companionNotebook} />
            </div>
          )}

          {/* Module Progress Completion Toggle */}
          <ModuleCompletionBar
            moduleId={mod.id}
            courseSlug={course.slug}
            moduleSlug={mod.slug}
            moduleTitle={`${course.number}.${mod.number} ${mod.title}`}
          />

          {/* Previous / Next Module Navigation */}
          <nav
            aria-label="Lesson pagination"
            className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border-subtle)] pt-6"
          >
            {prevModule ? (
              <Link
                href={`/courses/${course.slug}/${prevModule.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>
                  {course.number}.{prevModule.number} {prevModule.title}
                </span>
              </Link>
            ) : (
              <Link
                href={`/courses/${course.slug}`}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Course {course.number} overview
              </Link>
            )}

            {nextModule ? (
              <Link
                href={`/courses/${course.slug}/${nextModule.slug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                <span>
                  Next: {course.number}.{nextModule.number} {nextModule.title}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-white hover:opacity-90"
              >
                Back to all courses
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
          </nav>
        </article>
      </div>
    </div>
  );
}
