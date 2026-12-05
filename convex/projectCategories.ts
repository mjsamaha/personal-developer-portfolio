import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { writeAudit } from "./lib/audit";
import { requireAdmin } from "./lib/auth";
import { compareAdminOrder, type MoveDirection } from "./lib/ordering";
import { assertTaxonomyUnique, taxonomyFields, validateTaxonomy } from "./lib/taxonomy";

const PROJECT_STATUSES = ["draft", "review", "published", "archived"] as const;

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("projectCategories").collect();
    return rows.sort(compareAdminOrder);
  },
});

export const adminCreate = mutation({
  args: { name: v.string(), slug: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields = taxonomyFields(args.name, args.slug?.trim() ? args.slug : undefined);
    validateTaxonomy(fields);
    await assertTaxonomyUnique(ctx, "projectCategories", fields);

    const existing = await ctx.db.query("projectCategories").collect();
    const id = await ctx.db.insert("projectCategories", {
      ...fields,
      sortOrder: existing.length === 0 ? 0 : Math.max(...existing.map((row) => row.sortOrder)) + 1,
    });
    await writeAudit(ctx, {
      actorId,
      action: "projectCategories.create",
      entityTable: "projectCategories",
      entityId: id,
      changedFields: ["name", "slug", "sortOrder"],
    });
    return await ctx.db.get(id);
  },
});

// The slug only changes when one is supplied, because it appears in shareable filter addresses.
export const adminUpdate = mutation({
  args: {
    id: v.id("projectCategories"),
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
    await assertTaxonomyUnique(ctx, "projectCategories", fields, args.id);

    const changedFields = (["name", "slug"] as const).filter(
      (field) => fields[field] !== existing[field],
    );
    await ctx.db.patch(args.id, fields);
    await writeAudit(ctx, {
      actorId,
      action: "projectCategories.update",
      entityTable: "projectCategories",
      entityId: args.id,
      changedFields,
    });
    return await ctx.db.get(args.id);
  },
});

export const adminMove = mutation({
  args: {
    id: v.id("projectCategories"),
    direction: v.union(v.literal("up"), v.literal("down")),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const rows = (await ctx.db.query("projectCategories").collect()).sort(compareAdminOrder);
    const index = rows.findIndex((row) => row._id === args.id);
    if (index === -1) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    const direction: MoveDirection = args.direction;
    const neighborIndex = direction === "up" ? index - 1 : index + 1;
    if (neighborIndex < 0 || neighborIndex >= rows.length) {
      throw new ConvexError({
        field: "direction",
        message: direction === "up" ? "is already first" : "is already last",
      });
    }

    // Swapping values is only safe when every position is distinct; with ties, renumber instead.
    const reordered = [...rows];
    [reordered[index], reordered[neighborIndex]] = [reordered[neighborIndex], reordered[index]];
    const distinct = rows.every((row, i) => i === 0 || rows[i - 1].sortOrder < row.sortOrder);
    const next = new Map<string, number>();
    if (distinct) {
      next.set(rows[index]._id, rows[neighborIndex].sortOrder);
      next.set(rows[neighborIndex]._id, rows[index].sortOrder);
    } else {
      reordered.forEach((row, position) => next.set(row._id, position));
    }
    for (const row of rows) {
      const sortOrder = next.get(row._id);
      if (sortOrder !== undefined && sortOrder !== row.sortOrder) {
        await ctx.db.patch(row._id, { sortOrder });
      }
    }

    await writeAudit(ctx, {
      actorId,
      action: "projectCategories.move",
      entityTable: "projectCategories",
      entityId: args.id,
      changedFields: ["sortOrder"],
    });
    return { ok: true as const };
  },
});

// A category used by a project in any status cannot be deleted; one point lookup per status.
export const adminRemove = mutation({
  args: { id: v.id("projectCategories") },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    for (const status of PROJECT_STATUSES) {
      const user = await ctx.db
        .query("projects")
        .withIndex("by_status_categoryId", (q) => q.eq("status", status).eq("categoryId", args.id))
        .first();
      if (user !== null) {
        throw new ConvexError({ field: "id", message: "is in use by a project" });
      }
    }

    await ctx.db.delete(args.id);
    await writeAudit(ctx, {
      actorId,
      action: "projectCategories.delete",
      entityTable: "projectCategories",
      entityId: args.id,
      changedFields: ["_deleted"],
    });
    return { deleted: true as const };
  },
});
