import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Code2,
  Compass,
  FileCode2,
  Sparkles,
} from "lucide-react";
import {
  COURSES,
  TOTAL_MODULES,
  TOTAL_SANDBOXES,
} from "@/data/curriculum";
import { KinematicsFrameSandbox } from "@/components/KinematicsFrameSandbox";
import { CourseProgressBar } from "@/components/CourseProgressBar";
import { markdownAlternates } from "@/lib/site";

export const metadata: Metadata = {
  alternates: markdownAlternates("/index.md"),
};

const HOW_IT_WORKS_CARDS = [
  {
    icon: Compass,
    badge: "1 · Plain-English Intuition",
    title: "Every term & symbol defined first",
    description:
      "No surprise Greek letters or unintroduced physics jargon. Every concept starts with everyday intuition and analogies to familiar Python and TypeScript ideas — nested DOM elements, pure functions, loops, and state dicts.",
  },
  {
    icon: Sparkles,
    badge: "2 · Interactive Browser Labs",
    title: "Drag, scrub, and break things visually",
    description:
      "Before reading a single equation, you can bend robot joints, switch camera points of view, paint obstacle walls, or poke a PID controller to feel what the math actually describes.",
  },
  {
    icon: FileCode2,
    badge: "3 · Zero-Install Python Notebooks",
    title: "Readable NumPy, no C++ or ROS headaches",
    description:
      "Every module includes a short, self-contained Python notebook you can run right in your browser tab or in Google Colab — built with plain NumPy and clear comments explaining every matrix operation.",
  },
  {
    icon: Code2,
    badge: "4 · Connected to Modern Robot AI",
    title: "From coordinate frames to embodied AI",
    description:
      "Each lesson ties classical geometry, planning, and control directly to how modern simulation stacks, imitation learning, reinforcement learning, and Vision-Language-Action (VLA) models work in practice.",
  },
];

export default function HomePage() {
  return (
    <div className="pb-12">
      {/* Hero Section */}
      <section className="border-b border-[var(--border-subtle)] bg-engineering-grid">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-1 text-xs font-medium text-[var(--ink-secondary)] shadow-xs">
              <span
                className="h-2 w-2 rounded-full bg-[var(--brand-accent)]"
                aria-hidden="true"
              />
              <span>
                {COURSES.length} beginner-friendly courses · {TOTAL_MODULES}{" "}
                modules · {TOTAL_SANDBOXES} interactive labs
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-5xl sm:leading-[1.12]">
              Build robotics intuition visually, before the dense equations.
            </h1>

            <p className="text-base leading-relaxed text-[var(--ink-secondary)] sm:text-lg">
              When you come to robotics from Python, TypeScript, or general
              software engineering, most resources drop you straight into walls
              of matrix notation before you ever get a feel for how joints,
              coordinate frames, or controllers actually behave.{" "}
              <span className="font-medium text-[var(--ink-primary)]">
                Robotics Concepts
              </span>{" "}
              flips that around — starting with everyday analogies, interactive
              browser labs, and readable code snippets, then showing how those
              same fundamentals power modern simulators and robot AI.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href={`/courses/${COURSES[0].slug}`}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--brand-accent)] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition-opacity hover:opacity-90"
              >
                Start Course 1: Frames &amp; Kinematics
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/courses"
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-4 py-2.5 text-sm font-medium text-[var(--ink-primary)] transition-colors hover:border-[var(--border-strong)]"
              >
                Browse full curriculum
              </Link>
              <Link
                href="/sandboxes"
                className="inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--ink-secondary)] transition-colors hover:text-[var(--ink-primary)]"
              >
                Explore interactive labs →
              </Link>
            </div>
          </div>

          {/* Featured Live Interactive Sandbox */}
          <div className="mt-12">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wider text-[var(--ink-muted)]">
                Try a live lab from Course 1 — move the sliders on the right or switch camera view
              </p>
              <Link
                href="/courses/frames-transform-networks-kinematics/forward-kinematics"
                className="text-xs font-medium text-[var(--brand-accent)] hover:underline"
              >
                Open full Module 1.4 lesson →
              </Link>
            </div>
            <KinematicsFrameSandbox compact />
          </div>
        </div>
      </section>

      {/* Six-Course Curriculum Path */}
      <section
        aria-labelledby="curriculum-heading"
        className="mx-auto max-w-6xl px-4 pt-16 sm:px-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2
              id="curriculum-heading"
              className="text-2xl font-bold tracking-tight text-[var(--ink-primary)] sm:text-3xl"
            >
              The six-course learning path
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)] sm:text-base">
              Written for software engineers and folks who recently learned to
              code in Python or TypeScript — zero mechanical engineering or
              robotics background assumed. Go straight through from Course 1 to
              Course 6, or jump into whatever topic your curiosity pulls you
              toward today.
            </p>
          </div>
          <Link
            href="/courses"
            className="text-sm font-medium text-[var(--brand-accent)] hover:underline"
          >
            View all {TOTAL_MODULES} modules →
          </Link>
        </div>

        <div className="course-accordion mt-8 grid gap-5 md:grid-cols-2">
          {COURSES.map((course) => (
            <article
              key={course.id}
              className="flex flex-col justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-5 shadow-xs transition-colors hover:border-[var(--border-strong)]"
            >
              <div>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className="inline-flex items-center gap-2 font-mono text-xs font-semibold"
                    style={{ color: course.accentHex }}
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: course.accentHex }}
                      aria-hidden="true"
                    />
                    COURSE 0{course.number} · {course.accentLabel}
                  </span>
                  <span className="font-mono text-xs text-[var(--ink-muted)]">
                    {course.modules.length} modules · {course.estimatedHours}
                  </span>
                </div>

                <h3 className="mt-2.5 text-lg font-semibold leading-snug text-[var(--ink-primary)]">
                  <Link
                    href={`/courses/${course.slug}`}
                    className="hover:text-[var(--brand-accent)]"
                  >
                    {course.title}
                  </Link>
                </h3>

                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-secondary)]">
                  {course.coreFocus}
                </p>

                <div className="mt-4">
                  <CourseProgressBar
                    courseSlug={course.slug}
                    courseTitle={course.title}
                    compact
                  />
                </div>

                {/* Expandable module syllabus using native <details> */}
                <details className="mt-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/70">
                  <summary className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-[var(--ink-primary)]">
                    <ChevronDown
                      className="accordion-chevron h-3.5 w-3.5 shrink-0 text-[var(--ink-muted)]"
                      aria-hidden="true"
                    />
                    <span>
                      Preview {course.modules.length} modules &amp;{" "}
                      {course.sandboxes.length} interactive labs
                    </span>
                  </summary>
                  <div className="border-t border-[var(--border-subtle)] px-3 py-2.5 space-y-2">
                    <ol className="space-y-1.5 text-xs text-[var(--ink-secondary)]">
                      {course.modules.map((mod) => (
                        <li key={mod.id} className="flex items-baseline gap-2">
                          <span className="font-mono text-[11px] text-[var(--ink-muted)]">
                            {course.number}.{mod.number}
                          </span>
                          <Link
                            href={`/courses/${course.slug}/${mod.slug}`}
                            className="hover:text-[var(--brand-accent)] hover:underline"
                          >
                            {mod.title}
                          </Link>
                        </li>
                      ))}
                    </ol>
                  </div>
                </details>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pt-4">
                <div className="flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-blue-700 dark:text-blue-300">
                    {course.sandboxes.length} browser labs
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-emerald-700 dark:text-emerald-300">
                    {course.modules.length} Python notebooks
                  </span>
                </div>

                <Link
                  href={`/courses/${course.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand-accent)] hover:underline"
                >
                  Open course
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Series Overview Table */}
      <section
        aria-labelledby="overview-table-heading"
        className="mx-auto max-w-6xl px-4 pt-16 sm:px-6"
      >
        <h2
          id="overview-table-heading"
          className="text-xl font-bold tracking-tight text-[var(--ink-primary)]"
        >
          Series overview at a glance
        </h2>
        <div className="mt-4 overflow-x-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-card)]">
          <table className="w-full min-w-[680px] border-collapse text-left text-sm">
            <caption className="visually-hidden">
              Overview of all six courses, their lesson modules, and interactive browser labs
            </caption>
            <thead>
              <tr className="border-b border-[var(--border-subtle)] bg-[var(--surface-subtle)] text-xs uppercase tracking-wider text-[var(--ink-muted)]">
                <th scope="col" className="px-4 py-3 font-semibold">
                  Course
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Modules Covered
                </th>
                <th scope="col" className="px-4 py-3 font-semibold">
                  Interactive Browser Labs
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {COURSES.map((course) => (
                <tr
                  key={course.id}
                  className="transition-colors hover:bg-[var(--surface-subtle)]/40"
                >
                  <th scope="row" className="px-4 py-3.5 align-top font-medium">
                    <Link
                      href={`/courses/${course.slug}`}
                      className="block text-[var(--ink-primary)] hover:text-[var(--brand-accent)]"
                    >
                      <span className="font-mono text-xs text-[var(--ink-muted)]">
                        Course {course.number}
                      </span>
                      <span className="mt-0.5 block font-semibold">
                        {course.title}
                      </span>
                    </Link>
                  </th>
                  <td className="px-4 py-3.5 align-top text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {course.modules.map((m) => m.title).join(" · ")}
                  </td>
                  <td className="px-4 py-3.5 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      {course.sandboxes.map((sb) => (
                        <span
                          key={sb.id}
                          className="rounded-md border border-[var(--border-subtle)] bg-[var(--surface-subtle)] px-2 py-0.5 text-xs text-[var(--ink-primary)]"
                        >
                          {sb.shortTitle}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Beginner-Friendly Learning Philosophy Section */}
      <section
        aria-labelledby="how-it-works-heading"
        className="mx-auto max-w-6xl px-4 pt-16 sm:px-6"
      >
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--surface-card)] p-6 sm:p-8">
          <div className="max-w-2xl space-y-2">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[var(--brand-accent)]">
              Made for Python &amp; TypeScript Coders
            </p>
            <h2
              id="how-it-works-heading"
              className="text-2xl font-bold tracking-tight text-[var(--ink-primary)]"
            >
              If you understand functions, arrays, and loops, you&apos;re ready
            </h2>
            <p className="text-sm leading-relaxed text-[var(--ink-secondary)]">
              You don&apos;t need a mechanical engineering degree or a heavy
              Linux/ROS setup to understand how robots think and move. Every
              lesson translates robotics math into software mental models you
              already use, pairs it with a live visual lab, and hands you a
              clean Python notebook you can tinker with in seconds.
            </p>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {HOW_IT_WORKS_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.badge}
                  className="rounded-xl border border-[var(--border-subtle)] bg-[var(--surface-subtle)]/60 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon
                      className="h-4 w-4 text-[var(--brand-accent)]"
                      aria-hidden="true"
                    />
                    <span className="rounded-full border border-[var(--border-subtle)] bg-[var(--surface-card)] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[var(--ink-secondary)]">
                      {card.badge}
                    </span>
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-[var(--ink-primary)]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-secondary)]">
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
