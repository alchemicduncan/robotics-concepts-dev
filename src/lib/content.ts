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

// Keep the subject links in curriculum order, even when the index is alphabetical.
const curriculum = ["mobile-robotics", "reinforcement-learning", "embodied-ai"];

export function getSiteNavLinks(subjects = getSubjects()): NavLinkItem[] {
  const links: NavLinkItem[] = [{ href: "/blog", label: "Blog" }];
  for (const slug of curriculum) {
    const subject = subjects.find((item) => item.slug === slug && item.inNav);
    if (subject) links.push({ href: subject.href, label: subject.name });
  }
  return [
    ...links,
    { href: "/glossary", label: "Glossary" },
    { href: "/resources", label: "Resources" },
  ];
}
