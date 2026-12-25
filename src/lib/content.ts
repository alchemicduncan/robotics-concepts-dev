import path from "node:path";
import {
  buildSubjectTree,
  filterArticlesBySubject,
  loadArticleBySlug,
  loadArticles,
  loadReferences,
} from "@concepts-run/kit/content";
import type { NavLinkItem } from "@concepts-run/kit/ui";

const CONTENT_DIR = path.join(process.cwd(), "content");
const POSTS_DIR = path.join(CONTENT_DIR, "posts");
const REFERENCES_FILE = path.join(CONTENT_DIR, "references.mdx");

export function getPosts() {
  return loadArticles(POSTS_DIR);
}

export function getPost(slug: string) {
  return loadArticleBySlug(POSTS_DIR, slug);
}

export function getSubjects() {
  return buildSubjectTree(getPosts());
}

export function getPostsForSubject(labelSlug: string, sublabelSlug?: string) {
  return filterArticlesBySubject(getPosts(), labelSlug, sublabelSlug);
}

export function getReferences() {
  return loadReferences(REFERENCES_FILE);
}

/**
 * Builds the site's top navigation (flat, no dropdowns):
 * - Blog
 * - Any top-level Subject label discovered in MDX frontmatter
 * - References
 */
export function getSiteNavLinks(): NavLinkItem[] {
  const subjects = getSubjects();
  const subjectLinks: NavLinkItem[] = subjects.map((subject) => ({
    href: subject.href,
    label: subject.name,
  }));

  return [
    { href: "/blog", label: "Blog" },
    ...subjectLinks,
    { href: "/references", label: "References" },
  ];
}
