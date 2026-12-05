import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { writeAudit } from "./lib/audit";
import {
  changedFieldNames,
  keepOrTrim,
  moveEntryAudited,
  removeEntry,
  setEntryStatus,
} from "./lib/adminEntries";
import { requireAdmin } from "./lib/auth";
import { listInAdminOrder, nextSortOrder, type OrderedDoc } from "./lib/ordering";
import { fieldLimits, status, validateStringLength } from "./lib/validators";

type SkillFields = {
  name: string;
  group: string;
};

function validateSkill(fields: SkillFields) {
  validateStringLength("name", fields.name, fieldLimits.skills.name);
  validateStringLength("group", fields.group, fieldLimits.skills.group);
}

// Categories are free text and match case- and whitespace-insensitively, like the public page.
function categoryOf(row: OrderedDoc) {
  return ("group" in row ? row.group : "").trim().toLowerCase();
}

export const adminList = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await listInAdminOrder(ctx, "skills", args.status);
  },
});

export const adminCreate = mutation({
  args: { name: v.string(), group: v.string() },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields: SkillFields = { name: args.name.trim(), group: args.group.trim() };
    validateSkill(fields);

    const id = await ctx.db.insert("skills", {
      ...fields,
      sortOrder: await nextSortOrder(ctx, "skills"),
      status: "draft",
      updatedAt: Date.now(),
    });
    await writeAudit(ctx, {
      actorId,
      action: "skills.create",
      entityTable: "skills",
      entityId: id,
      changedFields: ["name", "group", "sortOrder", "status"],
    });
    return await ctx.db.get(id);
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("skills"),
    name: v.optional(v.string()),
    group: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    const next: SkillFields = {
      name: keepOrTrim(args.name, existing.name),
      group: keepOrTrim(args.group, existing.group),
    };
    validateSkill(next);

    await ctx.db.patch(args.id, { ...next, updatedAt: Date.now() });
    await writeAudit(ctx, {
      actorId,
      action: "skills.update",
      entityTable: "skills",
      entityId: args.id,
      changedFields: changedFieldNames(existing, next),
    });
    return await ctx.db.get(args.id);
  },
});

export const adminSetStatus = mutation({
  args: { id: v.id("skills"), status },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await setEntryStatus(ctx, actorId, "skills", args.id, args.status);
  },
});

export const adminMove = mutation({
  args: { id: v.id("skills"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await moveEntryAudited(ctx, actorId, "skills", args.id, args.direction, categoryOf);
  },
});

export const adminRemove = mutation({
  args: { id: v.id("skills"), confirmDelete: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await removeEntry(ctx, actorId, "skills", args.id, args.confirmDelete);
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("skills")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    // _creationTime lets the page keep the first-entered casing for a category label.
    return rows.map((row) => ({
      _id: row._id,
      _creationTime: row._creationTime,
      name: row.name,
      group: row.group,
    }));
  },
});
