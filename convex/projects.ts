import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { sortProjects } from "../lib/projects/sort";
import {
  blankToUndefined,
  changedFieldNames,
  keepOrClear,
  keepOrTrim,
  moveEntryAudited,
} from "./lib/adminEntries";
import { writeAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { listInAdminOrder, nextSortOrder } from "./lib/ordering";
import { deleteMemberships, syncMemberships } from "./lib/projectMemberships";
import { slugify } from "./lib/slugs";
import {
  projectStage,
  requireCategory,
  requireTechnologies,
  status,
  throwFieldError,
  validateProjectFields,
  type ProjectFields,
} from "./lib/validators";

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
// never reach the result. Filter options and the normalized active filters come from the same
// snapshot as the matches. Filter values that are not offered are dropped one at a time; cover
// images (US4) extend this shape later.
export const listPublished = query({
  args: {
    categorySlug: v.optional(v.string()),
    technologySlugs: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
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

    const listed = sortProjects(published).flatMap((project) => {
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
    const listedCategorySlugs = new Set(listed.map((project) => project.category.slug));
    const listedTechnologySlugs = new Set(
      listed.flatMap((project) => project.technologies.map((technology) => technology.slug)),
    );
    const offeredCategories = [...categories.values()]
      .filter((category) => listedCategorySlugs.has(category.slug))
      .sort((a, b) => a.sortOrder - b.sortOrder || a._creationTime - b._creationTime);
    const offeredTechnologies = [...technologies.values()]
      .filter((technology) => listedTechnologySlugs.has(technology.slug))
      .sort(byNameKey);

    // Only offered values stay active, so a stale or unknown value can never select anything.
    const category = offeredCategories.find((option) => option.slug === args.categorySlug) ?? null;
    const selectedTechnologies = [...new Set(args.technologySlugs ?? [])].flatMap(
      (slug) => offeredTechnologies.find((option) => option.slug === slug) ?? [],
    );

    let projects = listed;
    if (selectedTechnologies.length > 0) {
      // Technologies are match-any: union the indexed memberships, deduplicated by project.
      const matchedIds = new Set<Id<"projects">>();
      for (const technology of selectedTechnologies) {
        const memberships = await ctx.db
          .query("projectTechnologyMemberships")
          .withIndex("by_status_technologyId_categoryId", (q) => {
            const byTechnology = q.eq("status", "published").eq("technologyId", technology._id);
            return category === null ? byTechnology : byTechnology.eq("categoryId", category._id);
          })
          .collect();
        memberships.forEach((membership) => matchedIds.add(membership.projectId));
      }
      // Membership rows are a projection, so each match is confirmed against the published list.
      projects = listed.filter((project) => matchedIds.has(project._id));
    } else if (category !== null) {
      const inCategory = await ctx.db
        .query("projects")
        .withIndex("by_status_categoryId", (q) =>
          q.eq("status", "published").eq("categoryId", category._id),
        )
        .collect();
      const matchedIds = new Set(inCategory.map((project) => project._id));
      projects = listed.filter((project) => matchedIds.has(project._id));
    }

    return {
      projects,
      options: {
        categories: offeredCategories.map(asPublic),
        technologies: offeredTechnologies.map(asPublic),
      },
      activeFilters: {
        categorySlug: category?.slug ?? null,
        technologySlugs: selectedTechnologies.map((technology) => technology.slug),
      },
    };
  },
});

async function requireProject(ctx: MutationCtx, id: Id<"projects">) {
  const project = await ctx.db.get(id);
  if (project === null) {
    throwFieldError("id", "was not found");
  }
  return project;
}

// Checked inside the writing transaction so two saves cannot claim the same address.
async function assertSlugAvailable(ctx: MutationCtx, slug: string, ownId?: Id<"projects">) {
  const taken = await ctx.db
    .query("projects")
    .withIndex("by_slug", (q) => q.eq("slug", slug))
    .first();
  if (taken !== null && taken._id !== ownId) {
    throwFieldError("slug", "is already used by another project");
  }
}

const optionalText = {
  objectives: v.optional(v.string()),
  architecture: v.optional(v.string()),
  repoUrl: v.optional(v.string()),
  liveUrl: v.optional(v.string()),
  documentationUrl: v.optional(v.string()),
  releaseInfo: v.optional(v.string()),
};

export const adminList = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await listInAdminOrder(ctx, "projects", args.status);
  },
});

export const adminGet = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.get(args.id);
  },
});

export const adminCreate = mutation({
  args: {
    title: v.string(),
    summary: v.string(),
    description: v.string(),
    stage: projectStage,
    categoryId: v.id("projectCategories"),
    slug: v.optional(v.string()),
    features: v.optional(v.array(v.string())),
    technologyIds: v.optional(v.array(v.id("projectTechnologies"))),
    ...optionalText,
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const title = args.title.trim();
    const fields: ProjectFields = {
      title,
      slug: blankToUndefined(args.slug) ?? slugify(title),
      summary: args.summary.trim(),
      description: args.description.trim(),
      objectives: blankToUndefined(args.objectives),
      features: (args.features ?? []).map((feature) => feature.trim()),
      architecture: blankToUndefined(args.architecture),
      repoUrl: blankToUndefined(args.repoUrl),
      liveUrl: blankToUndefined(args.liveUrl),
      documentationUrl: blankToUndefined(args.documentationUrl),
      releaseInfo: blankToUndefined(args.releaseInfo),
    };
    const technologyIds = args.technologyIds ?? [];

    validateProjectFields(fields);
    await requireCategory(ctx, args.categoryId);
    await requireTechnologies(ctx, technologyIds);
    await assertSlugAvailable(ctx, fields.slug);

    const id = await ctx.db.insert("projects", {
      ...fields,
      stage: args.stage,
      categoryId: args.categoryId,
      technologyIds,
      featured: false,
      sortOrder: await nextSortOrder(ctx, "projects"),
      status: "draft",
      updatedAt: Date.now(),
    });
    const created = await ctx.db.get(id);
    if (created === null) {
      throwFieldError("id", "was not found");
    }
    await syncMemberships(ctx, created);
    await writeAudit(ctx, {
      actorId,
      action: "projects.create",
      entityTable: "projects",
      entityId: id,
      changedFields: [
        ...Object.keys(fields).filter(
          (field) => fields[field as keyof ProjectFields] !== undefined,
        ),
        "stage",
        "categoryId",
        "technologyIds",
        "featured",
        "sortOrder",
        "status",
      ],
    });
    return created;
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("projects"),
    title: v.optional(v.string()),
    slug: v.optional(v.string()),
    summary: v.optional(v.string()),
    description: v.optional(v.string()),
    stage: v.optional(projectStage),
    categoryId: v.optional(v.id("projectCategories")),
    features: v.optional(v.array(v.string())),
    technologyIds: v.optional(v.array(v.id("projectTechnologies"))),
    ...optionalText,
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await requireProject(ctx, args.id);

    // Every key is listed, even when unset, so clearing an optional field shows up as a change.
    const next = {
      title: keepOrTrim(args.title, existing.title),
      // The address only changes when one is supplied, so retitling never moves a public URL.
      slug: keepOrTrim(args.slug, existing.slug),
      summary: keepOrTrim(args.summary, existing.summary),
      description: keepOrTrim(args.description, existing.description),
      objectives: keepOrClear(args.objectives, existing.objectives),
      features: args.features?.map((feature) => feature.trim()) ?? existing.features,
      architecture: keepOrClear(args.architecture, existing.architecture),
      repoUrl: keepOrClear(args.repoUrl, existing.repoUrl),
      liveUrl: keepOrClear(args.liveUrl, existing.liveUrl),
      documentationUrl: keepOrClear(args.documentationUrl, existing.documentationUrl),
      releaseInfo: keepOrClear(args.releaseInfo, existing.releaseInfo),
      stage: args.stage ?? existing.stage,
      categoryId: args.categoryId ?? existing.categoryId,
      technologyIds: args.technologyIds ?? existing.technologyIds,
    };

    validateProjectFields(next);
    if (args.categoryId !== undefined) {
      await requireCategory(ctx, args.categoryId);
    }
    if (args.technologyIds !== undefined) {
      await requireTechnologies(ctx, args.technologyIds);
    }
    if (next.slug !== existing.slug) {
      await assertSlugAvailable(ctx, next.slug, existing._id);
    }

    await ctx.db.patch(args.id, { ...next, updatedAt: Date.now() });
    const updated = await ctx.db.get(args.id);
    if (updated === null) {
      throwFieldError("id", "was not found");
    }
    await syncMemberships(ctx, updated);
    await writeAudit(ctx, {
      actorId,
      action: "projects.update",
      entityTable: "projects",
      entityId: args.id,
      changedFields: changedFieldNames(existing, next),
    });
    return updated;
  },
});

export const adminSetStatus = mutation({
  args: { id: v.id("projects"), status },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await requireProject(ctx, args.id);
    const stampsPublishedAt = args.status === "published" && existing.publishedAt === undefined;

    const changedFields: string[] = [];
    if (existing.status !== args.status) {
      changedFields.push("status");
    }
    if (stampsPublishedAt) {
      changedFields.push("publishedAt");
    }

    const now = Date.now();
    await ctx.db.patch(args.id, {
      status: args.status,
      publishedAt: stampsPublishedAt ? now : existing.publishedAt,
      updatedAt: now,
    });
    const updated = await ctx.db.get(args.id);
    if (updated === null) {
      throwFieldError("id", "was not found");
    }
    await syncMemberships(ctx, updated);
    await writeAudit(ctx, {
      actorId,
      action: "projects.setStatus",
      entityTable: "projects",
      entityId: args.id,
      changedFields,
    });
    return updated;
  },
});

// Featured projects list first on the public page, ahead of the saved order.
export const adminSetFeatured = mutation({
  args: { id: v.id("projects"), featured: v.boolean() },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await requireProject(ctx, args.id);
    // Setting the value it already has changes nothing, so it leaves no audit entry either.
    if (existing.featured === args.featured) {
      return existing;
    }

    await ctx.db.patch(args.id, { featured: args.featured, updatedAt: Date.now() });
    const updated = await ctx.db.get(args.id);
    if (updated === null) {
      throwFieldError("id", "was not found");
    }
    await writeAudit(ctx, {
      actorId,
      action: "projects.setFeatured",
      entityTable: "projects",
      entityId: args.id,
      changedFields: ["featured"],
    });
    return updated;
  },
});

// Swaps with the neighbor in admin order across every status; the public list applies the
// featured-first comparator on top of this order.
export const adminMove = mutation({
  args: { id: v.id("projects"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await moveEntryAudited(ctx, actorId, "projects", args.id, args.direction);
  },
});

// Only a never-published draft can be deleted for good, and only when confirmed. Anything that
// was ever public, or is not a draft, is archived so it stays restorable.
export const adminRemove = mutation({
  args: { id: v.id("projects"), confirmDelete: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const project = await requireProject(ctx, args.id);

    if (project.status === "archived") {
      throw new ConvexError({ field: "status", message: "is already archived" });
    }

    if (project.status === "draft" && project.publishedAt === undefined) {
      if (args.confirmDelete !== true) {
        throw new ConvexError({
          field: "confirmDelete",
          message: "is required to permanently delete a draft",
        });
      }
      await deleteMemberships(ctx, project._id);
      await ctx.db.delete(project._id);
      await writeAudit(ctx, {
        actorId,
        action: "projects.delete",
        entityTable: "projects",
        entityId: project._id,
        changedFields: ["_deleted"],
      });
      return { deleted: true as const };
    }

    await ctx.db.patch(project._id, { status: "archived", updatedAt: Date.now() });
    await syncMemberships(ctx, { ...project, status: "archived" });
    await writeAudit(ctx, {
      actorId,
      action: "projects.archive",
      entityTable: "projects",
      entityId: project._id,
      changedFields: ["status"],
    });
    return { archived: true as const };
  },
});
