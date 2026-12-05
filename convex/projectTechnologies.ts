import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { writeAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { assertTaxonomyUnique, taxonomyFields, validateTaxonomy } from "./lib/taxonomy";

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    // nameKey is the lowercased name, so its index order is the alphabetical order.
    return await ctx.db.query("projectTechnologies").withIndex("by_nameKey").collect();
  },
});

export const adminCreate = mutation({
  args: { name: v.string(), slug: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields = taxonomyFields(args.name, args.slug?.trim() ? args.slug : undefined);
    validateTaxonomy(fields);
    await assertTaxonomyUnique(ctx, "projectTechnologies", fields);

    const id = await ctx.db.insert("projectTechnologies", fields);
    await writeAudit(ctx, {
      actorId,
      action: "projectTechnologies.create",
      entityTable: "projectTechnologies",
      entityId: id,
      changedFields: ["name", "slug"],
    });
    return await ctx.db.get(id);
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("projectTechnologies"),
    name: v.optional(v.string()),
    slug: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    const fields = taxonomyFields(args.name ?? existing.name, args.slug ?? existing.slug);
    validateTaxonomy(fields);
    await assertTaxonomyUnique(ctx, "projectTechnologies", fields, args.id);

    const changedFields = (["name", "slug"] as const).filter(
      (field) => fields[field] !== existing[field],
    );
    await ctx.db.patch(args.id, fields);
    await writeAudit(ctx, {
      actorId,
      action: "projectTechnologies.update",
      entityTable: "projectTechnologies",
      entityId: args.id,
      changedFields,
    });
    return await ctx.db.get(args.id);
  },
});

// Memberships mirror every project's technologies in any status, so one lookup answers "in use".
export const adminRemove = mutation({
  args: { id: v.id("projectTechnologies") },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    const user = await ctx.db
      .query("projectTechnologyMemberships")
      .withIndex("by_technologyId", (q) => q.eq("technologyId", args.id))
      .first();
    if (user !== null) {
      throw new ConvexError({ field: "id", message: "is in use by a project" });
    }

    await ctx.db.delete(args.id);
    await writeAudit(ctx, {
      actorId,
      action: "projectTechnologies.delete",
      entityTable: "projectTechnologies",
      entityId: args.id,
      changedFields: ["_deleted"],
    });
    return { deleted: true as const };
  },
});
