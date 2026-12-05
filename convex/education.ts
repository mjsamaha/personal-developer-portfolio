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

type EducationFields = {
  institution: string;
  credential: string;
  field: string | undefined;
  startDate: string | undefined;
  endDate: string | undefined;
  summary: string | undefined;
};

function validateEducation(fields: EducationFields) {
  validateStringLength("institution", fields.institution, fieldLimits.education.institution);
  validateStringLength("credential", fields.credential, fieldLimits.education.credential);
  if (fields.field !== undefined) {
    validateStringLength("field", fields.field, fieldLimits.education.field);
  }
  if (fields.summary !== undefined) {
    validateStringLength("summary", fields.summary, fieldLimits.education.summary);
  }
  if (fields.startDate !== undefined) {
    validateCalendarDate("startDate", fields.startDate);
  }
  if (fields.endDate !== undefined) {
    validateCalendarDate("endDate", fields.endDate);
  }
  validateDateRange("startDate", fields.startDate, "endDate", fields.endDate);
}

export const adminList = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await listInAdminOrder(ctx, "education", args.status);
  },
});

export const adminCreate = mutation({
  args: {
    institution: v.string(),
    credential: v.string(),
    field: v.optional(v.string()),
    startDate: v.optional(v.string()),
    endDate: v.optional(v.string()),
    summary: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields: EducationFields = {
      institution: args.institution.trim(),
      credential: args.credential.trim(),
      field: blankToUndefined(args.field),
      startDate: blankToUndefined(args.startDate),
      endDate: blankToUndefined(args.endDate),
      summary: blankToUndefined(args.summary),
    };
    validateEducation(fields);

    const id = await ctx.db.insert("education", {
      ...fields,
      sortOrder: await nextSortOrder(ctx, "education"),
      status: "draft",
      updatedAt: Date.now(),
    });
    await writeAudit(ctx, {
      actorId,
      action: "education.create",
      entityTable: "education",
      entityId: id,
      changedFields: [...providedFieldNames(fields), "sortOrder", "status"],
    });
    return await ctx.db.get(id);
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("education"),
    institution: v.optional(v.string()),
    credential: v.optional(v.string()),
    field: v.optional(v.string()),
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
    const next: EducationFields = {
      institution: keepOrTrim(args.institution, existing.institution),
      credential: keepOrTrim(args.credential, existing.credential),
      field: keepOrClear(args.field, existing.field),
      startDate: keepOrClear(args.startDate, existing.startDate),
      endDate: keepOrClear(args.endDate, existing.endDate),
      summary: keepOrClear(args.summary, existing.summary),
    };
    validateEducation(next);

    await ctx.db.patch(args.id, { ...next, updatedAt: Date.now() });
    await writeAudit(ctx, {
      actorId,
      action: "education.update",
      entityTable: "education",
      entityId: args.id,
      changedFields: changedFieldNames(existing, next),
    });
    return await ctx.db.get(args.id);
  },
});

export const adminSetStatus = mutation({
  args: { id: v.id("education"), status },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await setEntryStatus(ctx, actorId, "education", args.id, args.status);
  },
});

export const adminMove = mutation({
  args: { id: v.id("education"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await moveEntryAudited(ctx, actorId, "education", args.id, args.direction);
  },
});

export const adminRemove = mutation({
  args: { id: v.id("education"), confirmDelete: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await removeEntry(ctx, actorId, "education", args.id, args.confirmDelete);
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("education")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      institution: row.institution,
      credential: row.credential,
      field: row.field,
      startDate: row.startDate,
      endDate: row.endDate,
      summary: row.summary,
    }));
  },
});
