import path from "node:path";
import {
  buildSubjectTree,
  filterArticlesBySubject,
  loadArticleBySlug,
  loadArticles,
  loadResources,
} from "@concepts-run/kit/content";
import type { NavLinkItem } from "@concepts-run/kit/ui";

const CONTENT_DIR = path.join(process.cwd(), "content");
const POSTS_DIR = path.join(CONTENT_DIR, "posts");
const RESOURCES_FILE = path.join(CONTENT_DIR, "resources.mdx");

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

export function getResources() {
  return loadResources(RESOURCES_FILE);
}

/**
 * Builds the site's top navigation (flat, minimal):
 * - Blog
 * - Glossary
 * - Resources
 */
export function getSiteNavLinks(): NavLinkItem[] {
  return [
    { href: "/blog", label: "Blog" },
    { href: "/glossary", label: "Glossary" },
    { href: "/resources", label: "Resources" },
  ];
}
