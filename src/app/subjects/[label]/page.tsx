import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectIndexView } from "@concepts-run/kit/ui";
import { getArticlesForSubject, getSubjects } from "@/lib/content";

export function generateStaticParams() {
  const subjects = getSubjects();
  if (subjects.length === 0) {
    return [{ label: "_empty" }];
  }
  return subjects.map((subject) => ({ label: subject.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ label: string }>;
}): Promise<Metadata> {
  const { label } = await params;
  const subject = getSubjects().find((s) => s.slug === label);
  return { title: subject ? subject.name : "Subject" };
}

export default async function SubjectPage({
  params,
}: {
  params: Promise<{ label: string }>;
}) {
  const { label } = await params;
  if (label === "_empty") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-sm text-[var(--ink-secondary)]">
          Subjects appear automatically when MDX articles include a{" "}
          <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
            label
          </code>{" "}
          in frontmatter.
        </p>
      </div>
    );
  }

  const subject = getSubjects().find((s) => s.slug === label);
  if (!subject) notFound();

  return (
    <SubjectIndexView
      subject={subject}
      articles={getArticlesForSubject(label)}
      LinkComponent={Link}
    />
  );
}
