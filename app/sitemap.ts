import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { api } from "@/convex/_generated/api";
import { buildProjectSitemap } from "@/lib/projects/sitemap";
import { siteOrigin } from "@/lib/site-url";

// Generated on every request so a project that was just unpublished is not listed from a stale copy.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const published = await fetchQuery(api.projects.listPublishedSlugs, {});
  return buildProjectSitemap(siteOrigin(), published);
}
