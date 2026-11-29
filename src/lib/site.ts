export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.GITHUB_PAGES === "true"
    ? "https://alchemicduncan.github.io/robotics-concepts-dev"
    : "https://roboticsconcepts.dev")
).replace(/\/+$/, "");

export function withBasePath(routePath: string): string {
  const normalized = routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `${BASE_PATH}${normalized}`;
}

export function absoluteUrl(routePath: string): string {
  const normalized = routePath.startsWith("/") ? routePath : `/${routePath}`;
  return `${SITE_URL}${normalized}`;
}

export function markdownAlternates(mdRoutePath: string) {
  return {
    types: {
      "text/markdown": absoluteUrl(mdRoutePath),
    },
  };
}
