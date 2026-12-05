import type { MetadataRoute } from "next";

type PublishedSlug = { slug: string; updatedAt: number };

// The projects landing page plus one entry per published project, and nothing else: no admin
// routes and no media addresses. The caller supplies only slugs the backend reports as published.
export function buildProjectSitemap(
  origin: string,
  published: readonly PublishedSlug[],
): MetadataRoute.Sitemap {
  return [
    { url: `${origin}/projects` },
    ...published.map(({ slug, updatedAt }) => ({
      url: `${origin}/projects/${encodeURIComponent(slug)}`,
      lastModified: new Date(updatedAt),
    })),
  ];
}
