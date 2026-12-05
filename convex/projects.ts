import { v } from "convex/values";
import { query } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { sortProjects } from "../lib/projects/sort";

type Taxonomy = { slug: string; name: string };

const byNameKey = (a: { nameKey: string }, b: { nameKey: string }) =>
  a.nameKey < b.nameKey ? -1 : a.nameKey > b.nameKey ? 1 : 0;

// Public detail read. The lookup is status-first, so a project that is not published is never
// even fetched, and every non-public address (draft, review, archived, deleted, or unknown) gives
// the same null. Only fields the page renders are returned; optional ones are left out when unset.
export const getPublishedBySlug = query({
  args: { slug: v.string() },
  handler: async (ctx, args) => {
    const project = await ctx.db
      .query("projects")
      .withIndex("by_status_slug", (q) => q.eq("status", "published").eq("slug", args.slug))
      .first();
    if (project === null) {
      return null;
    }

    const category = await ctx.db.get(project.categoryId);
    // A broken category reference reads the same as a missing project rather than as an error.
    if (category === null) {
      return null;
    }
    const technologies = (
      await Promise.all(project.technologyIds.map((id) => ctx.db.get(id)))
    ).flatMap((technology) => technology ?? []);

    return {
      _id: project._id,
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      description: project.description,
      ...(project.objectives !== undefined && { objectives: project.objectives }),
      features: project.features,
      ...(project.architecture !== undefined && { architecture: project.architecture }),
      ...(project.repoUrl !== undefined && { repoUrl: project.repoUrl }),
      ...(project.liveUrl !== undefined && { liveUrl: project.liveUrl }),
      ...(project.documentationUrl !== undefined && {
        documentationUrl: project.documentationUrl,
      }),
      stage: project.stage,
      ...(project.releaseInfo !== undefined && { releaseInfo: project.releaseInfo }),
      category: { slug: category.slug, name: category.name },
      technologies: technologies.sort(byNameKey).map(({ slug, name }) => ({ slug, name })),
    };
  },
});

// The generated sitemap lists these, so it carries nothing but the address and its last change.
export const listPublishedSlugs = query({
  args: {},
  handler: async (ctx) => {
    const published = await ctx.db
      .query("projects")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();
    return published.map(({ slug, updatedAt }) => ({ slug, updatedAt }));
  },
});

// Public read for the projects page. It only ever reads rows through the published branch of the
// status index, so unpublished projects, and the categories and technologies only they use,
// never reach the result. Filters (US5) and cover images (US4) extend this shape later.
export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const published = await ctx.db
      .query("projects")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    const categoryIds = new Set<Id<"projectCategories">>();
    const technologyIds = new Set<Id<"projectTechnologies">>();
    for (const project of published) {
      categoryIds.add(project.categoryId);
      project.technologyIds.forEach((id) => technologyIds.add(id));
    }

    const categories = new Map<Id<"projectCategories">, Doc<"projectCategories">>();
    for (const id of categoryIds) {
      const category = await ctx.db.get(id);
      if (category !== null) {
        categories.set(id, category);
      }
    }
    const technologies = new Map<Id<"projectTechnologies">, Doc<"projectTechnologies">>();
    for (const id of technologyIds) {
      const technology = await ctx.db.get(id);
      if (technology !== null) {
        technologies.set(id, technology);
      }
    }

    const asPublic = ({ slug, name }: Taxonomy): Taxonomy => ({ slug, name });

    const projects = sortProjects(published).flatMap((project) => {
      const category = categories.get(project.categoryId);
      // Deleting a category that a project uses is refused, so this only guards a broken reference.
      if (category === undefined) {
        return [];
      }
      return [
        {
          _id: project._id,
          slug: project.slug,
          title: project.title,
          summary: project.summary,
          stage: project.stage,
          featured: project.featured,
          category: asPublic(category),
          technologies: project.technologyIds
            .flatMap((id) => technologies.get(id) ?? [])
            .sort(byNameKey)
            .map(asPublic),
        },
      ];
    });

    // Options come only from projects that are listed, so they cannot name anything unpublished.
    const listedCategorySlugs = new Set(projects.map((project) => project.category.slug));
    const listedTechnologySlugs = new Set(
      projects.flatMap((project) => project.technologies.map((technology) => technology.slug)),
    );

    return {
      projects,
      options: {
        categories: [...categories.values()]
          .filter((category) => listedCategorySlugs.has(category.slug))
          .sort((a, b) => a.sortOrder - b.sortOrder || a._creationTime - b._creationTime)
          .map(asPublic),
        technologies: [...technologies.values()]
          .filter((technology) => listedTechnologySlugs.has(technology.slug))
          .sort(byNameKey)
          .map(asPublic),
      },
      activeFilters: { categorySlug: null as string | null, technologySlugs: [] as string[] },
    };
  },
});
