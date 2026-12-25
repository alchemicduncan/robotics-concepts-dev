import type { Metadata } from "next";
import Link from "next/link";
import { ArticlesIndexView } from "@concepts-run/kit/ui";
import { getArticles, getSubjects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Articles",
  description: "Blog posts, tutorials, and interactive MDX explainers.",
};

export default function ArticlesPage() {
  return (
    <ArticlesIndexView
      articles={getArticles()}
      subjects={getSubjects()}
      LinkComponent={Link}
    />
  );
}
