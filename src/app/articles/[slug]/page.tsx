import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { ArticleShellView } from "@concepts-run/kit/ui";
import { mdxComponents } from "@/components/mdx-components";
import { getArticle, getArticles } from "@/lib/content";

export function generateStaticParams() {
  const articles = getArticles();
  if (articles.length === 0) {
    return [{ slug: "_empty" }];
  }
  return articles.map((article) => ({ slug: article.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticle(slug);
  if (!article) return { title: "Article" };
  return {
    title: article.title,
    description: article.description,
  };
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "_empty") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-sm text-[var(--ink-secondary)]">
          No articles published yet. Add MDX files to{" "}
          <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
            content/articles/
          </code>
          .
        </p>
      </div>
    );
  }

  const article = getArticle(slug);
  if (!article) notFound();

  return (
    <ArticleShellView article={article} LinkComponent={Link}>
      <MDXRemote source={article.content} components={mdxComponents} />
    </ArticleShellView>
  );
}
