import type { Metadata } from "next";
import Link from "next/link";
import { BlogIndexView } from "@concepts-run/kit/ui";
import { getPosts, getSubjects } from "@/lib/content";

export const metadata: Metadata = {
  title: "Blog",
  description: "Posts, tutorials, and interactive MDX explainers.",
};

export default function BlogPage() {
  return (
    <BlogIndexView
      posts={getPosts()}
      subjects={getSubjects()}
      LinkComponent={Link}
    />
  );
}
