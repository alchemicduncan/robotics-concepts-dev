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
const ARTICLES_DIR = path.join(CONTENT_DIR, "articles");
const REFERENCES_FILE = path.join(CONTENT_DIR, "references.mdx");

export function getArticles() {
  return loadArticles(ARTICLES_DIR);
}

export function getArticle(slug: string) {
  return loadArticleBySlug(ARTICLES_DIR, slug);
}

export function getSubjects() {
  return buildSubjectTree(getArticles());
}

export function getArticlesForSubject(labelSlug: string, sublabelSlug?: string) {
  return filterArticlesBySubject(getArticles(), labelSlug, sublabelSlug);
}

export function getReferences() {
  return loadReferences(REFERENCES_FILE);
}

/**
 * Builds the site's top navigation:
 * - Always starts with Articles
 * - Automatically inserts any top-level Subject label discovered in MDX frontmatter,
 *   with nested sublabels as dropdown items
 * - Always ends with References
 */
export function getSiteNavLinks(): NavLinkItem[] {
  const subjects = getSubjects();
  const subjectLinks: NavLinkItem[] = subjects.map((subject) => ({
    href: subject.href,
    label: subject.name,
    children:
      subject.sublabels.length > 0
        ? subject.sublabels.map((sub) => ({
            href: sub.href,
            label: sub.name,
            count: sub.count,
          }))
        : undefined,
  }));

  return [
    { href: "/articles", label: "Articles" },
    ...subjectLinks,
    { href: "/references", label: "References" },
  ];
}
