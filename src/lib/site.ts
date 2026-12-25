import { createSiteConfig } from "@concepts-run/kit";

export const site = createSiteConfig({
  defaultSiteUrl: "https://roboticsconcepts.dev",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH,
});

export const BASE_PATH = site.basePath;
export const SITE_URL = site.siteUrl;
export const { withBasePath, absoluteUrl } = site;
