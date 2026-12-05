import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { writeAudit } from "./lib/audit";
import {
  blankToUndefined,
  changedFieldNames,
  keepOrClear,
  keepOrTrim,
  moveEntryAudited,
  providedFieldNames,
  removeEntry,
  setEntryStatus,
} from "./lib/adminEntries";
import { requireAdmin } from "./lib/auth";
import { listInAdminOrder, nextSortOrder } from "./lib/ordering";
import {
  fieldLimits,
  status,
  validateCalendarDate,
  validateDateRange,
  validateStringLength,
} from "./lib/validators";

type ExperienceFields = {
  company: string;
  title: string;
  location: string | undefined;
  startDate: string;
  endDate: string | undefined;
  summary: string;
};

function validateExperience(fields: ExperienceFields) {
  validateStringLength("company", fields.company, fieldLimits.experiences.company);
  validateStringLength("title", fields.title, fieldLimits.experiences.title);
  if (fields.location !== undefined) {
    validateStringLength("location", fields.location, fieldLimits.experiences.location);
  }
  validateStringLength("summary", fields.summary, fieldLimits.experiences.summary);
  validateCalendarDate("startDate", fields.startDate);
  if (fields.endDate !== undefined) {
    validateCalendarDate("endDate", fields.endDate);
  }
  validateDateRange("startDate", fields.startDate, "endDate", fields.endDate);
}

export const adminList = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await listInAdminOrder(ctx, "experiences", args.status);
  },
});

export const adminCreate = mutation({
  args: {
    company: v.string(),
    title: v.string(),
    location: v.optional(v.string()),
    startDate: v.string(),
    endDate: v.optional(v.string()),
    summary: v.string(),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields: ExperienceFields = {
      company: args.company.trim(),
      title: args.title.trim(),
      location: blankToUndefined(args.location),
      startDate: args.startDate.trim(),
      endDate: blankToUndefined(args.endDate),
      summary: args.summary.trim(),
    };
    validateExperience(fields);

    const id = await ctx.db.insert("experiences", {
      ...fields,
      sortOrder: await nextSortOrder(ctx, "experiences"),
      status: "draft",
      updatedAt: Date.now(),
    });
    await writeAudit(ctx, {
      actorId,
      action: "experiences.create",
      entityTable: "experiences",
      entityId: id,
      changedFields: [...providedFieldNames(fields), "sortOrder", "status"],
    });
    return await ctx.db.get(id);
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("experiences"),
    company: v.optional(v.string()),
    title: v.optional(v.string()),
    location: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    summary: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    // Validate the merged result so a partial update cannot leave an invalid combination.
    const next: ExperienceFields = {
      company: keepOrTrim(args.company, existing.company),
      title: keepOrTrim(args.title, existing.title),
      location: keepOrClear(args.location, existing.location),
      startDate: keepOrTrim(args.startDate, existing.startDate),
      endDate: keepOrClear(args.endDate, existing.endDate),
      summary: keepOrTrim(args.summary, existing.summary),
    };
    validateExperience(next);

    await ctx.db.patch(args.id, { ...next, updatedAt: Date.now() });
    await writeAudit(ctx, {
      actorId,
      action: "experiences.update",
      entityTable: "experiences",
      entityId: args.id,
      changedFields: changedFieldNames(existing, next),
    });
    return await ctx.db.get(args.id);
  },
});

export const adminSetStatus = mutation({
  args: { id: v.id("experiences"), status },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await setEntryStatus(ctx, actorId, "experiences", args.id, args.status);
  },
});

export const adminMove = mutation({
  args: { id: v.id("experiences"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await moveEntryAudited(ctx, actorId, "experiences", args.id, args.direction);
  },
});

export const adminRemove = mutation({
  args: { id: v.id("experiences"), confirmDelete: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await removeEntry(ctx, actorId, "experiences", args.id, args.confirmDelete);
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    // The index ends in _creationTime, so equal sortOrder values keep a stable order.
    const rows = await ctx.db
      .query("experiences")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      company: row.company,
      title: row.title,
      location: row.location,
      startDate: row.startDate,
      endDate: row.endDate,
      summary: row.summary,
    }));
  },
});
