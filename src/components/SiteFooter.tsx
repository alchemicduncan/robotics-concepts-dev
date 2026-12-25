import Link from "next/link";
import { ConceptsFooter } from "@concepts-run/kit/ui";
import { COURSES } from "@/data/curriculum";

export function SiteFooter() {
  return (
    <ConceptsFooter
      site="robotics"
      description="A beginner-friendly, interactive guide to robotics for software engineers and curious coders — building visual intuition first, defining every term in plain English, and connecting geometry and control to modern robot AI."
      middleColumnTitle="Six-Course Path"
      middleColumnContent={
        <ul className="space-y-2 text-sm">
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
      }
    />
  );
}
