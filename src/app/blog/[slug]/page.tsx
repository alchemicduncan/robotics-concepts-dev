import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MDXRemote } from "next-mdx-remote/rsc";
import { createConceptsMdxOptions } from "@concepts-run/kit/marimo";
import { PostShellView } from "@concepts-run/kit/ui";
import { mdxComponents } from "@/components/mdx-components";
import { getPost, getPosts } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export function generateStaticParams() {
  const posts = getPosts();
  if (posts.length === 0) {
    return [{ slug: "_empty" }];
  }
  return posts.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return { title: "Post" };
  return {
    title: post.title,
    description: post.description,
    alternates: {
      types: {
        "text/markdown": `${SITE_URL}/agent/posts/${post.slug}.md`,
      },
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === "_empty") {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <p className="text-sm text-[var(--ink-secondary)]">
          No posts published yet. Add MDX files to{" "}
          <code className="rounded bg-[var(--surface-code)] px-1.5 py-0.5 font-mono text-xs">
            content/posts/
          </code>
          .
        </p>
      </div>
    );
  }

  const post = getPost(slug);
  if (!post) notFound();

  return (
    <PostShellView
      post={post}
      site="robotics"
      siteUrl={SITE_URL}
      LinkComponent={Link}
    >
      <MDXRemote
        source={post.content}
        components={mdxComponents}
        options={createConceptsMdxOptions({ slug: post.slug })}
      />
    </PostShellView>
  );
}
