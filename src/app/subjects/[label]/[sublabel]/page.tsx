import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SubjectIndexView } from "@concepts-run/kit/ui";
import { getArticlesForSubject, getSubjects } from "@/lib/content";

export function generateStaticParams() {
  const pairs: { label: string; sublabel: string }[] = [];
  for (const subject of getSubjects()) {
    for (const sub of subject.sublabels) {
      pairs.push({ label: subject.slug, sublabel: sub.slug });
    }
  }
  if (pairs.length === 0) {
    return [{ label: "_empty", sublabel: "_empty" }];
  }
  return pairs;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ label: string; sublabel: string }>;
}): Promise<Metadata> {
  const { label, sublabel } = await params;
  const subject = getSubjects().find((s) => s.slug === label);
  const sub = subject?.sublabels.find((s) => s.slug === sublabel);
  return {
    title: subject && sub ? `${subject.name}: ${sub.name}` : "Subject",
  };
}

export default async function SublabelPage({
  params,
}: {
  params: Promise<{ label: string; sublabel: string }>;
}) {
  const { label, sublabel } = await params;
  if (label === "_empty" || sublabel === "_empty") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-sm text-[var(--ink-secondary)]">
          Sublabels appear automatically when MDX articles include{" "}
          <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
            sublabel
          </code>{" "}
          or{" "}
          <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
            labels: [&quot;Subject/Sublabel&quot;]
          </code>{" "}
          in frontmatter.
        </p>
      </div>
    );
  }

  const subject = getSubjects().find((s) => s.slug === label);
  const sub = subject?.sublabels.find((s) => s.slug === sublabel);
  if (!subject || !sub) notFound();

  return (
    <SubjectIndexView
      subject={subject}
      activeSublabelSlug={sublabel}
      articles={getArticlesForSubject(label, sublabel)}
      LinkComponent={Link}
    />
  );
}
