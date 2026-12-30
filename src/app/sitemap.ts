import type { MetadataRoute } from "next";
import { getPosts, getSubjects } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const base: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: new Date(), priority: 1 },
    { url: `${SITE_URL}/glossary/`, priority: 0.8 },
    { url: `${SITE_URL}/blog/`, lastModified: new Date(), priority: 0.8 },
    { url: `${SITE_URL}/resources/`, lastModified: new Date(), priority: 0.8 },
  ];

  const postEntries: MetadataRoute.Sitemap = getPosts().map((p) => ({
    url: `${SITE_URL}/blog/${p.slug}/`,
    lastModified: p.date ? new Date(p.date) : new Date(),
    priority: 0.7,
  }));

  const subjectEntries: MetadataRoute.Sitemap = getSubjects().flatMap((sub) => [
    { url: `${SITE_URL}${sub.href}/`, lastModified: new Date(), priority: 0.6 },
    ...sub.sublabels.map((child) => ({
      url: `${SITE_URL}${child.href}/`,
      lastModified: new Date(),
      priority: 0.5,
    })),
  ]);

  return [...base, ...postEntries, ...subjectEntries];
}
