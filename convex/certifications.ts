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
  validateHttpsUrl,
  validateStringLength,
} from "./lib/validators";

type CertificationFields = {
  name: string;
  issuer: string;
  issuedDate: string | undefined;
  expiresDate: string | undefined;
  credentialUrl: string | undefined;
};

function validateCertification(fields: CertificationFields) {
  validateStringLength("name", fields.name, fieldLimits.certifications.name);
  validateStringLength("issuer", fields.issuer, fieldLimits.certifications.issuer);
  if (fields.issuedDate !== undefined) {
    validateCalendarDate("issuedDate", fields.issuedDate);
  }
  if (fields.expiresDate !== undefined) {
    validateCalendarDate("expiresDate", fields.expiresDate);
  }
  validateDateRange("issuedDate", fields.issuedDate, "expiresDate", fields.expiresDate);
  if (fields.credentialUrl !== undefined) {
    validateHttpsUrl("credentialUrl", fields.credentialUrl);
  }
}

export const adminList = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await listInAdminOrder(ctx, "certifications", args.status);
  },
});

export const adminCreate = mutation({
  args: {
    name: v.string(),
    issuer: v.string(),
    issuedDate: v.optional(v.string()),
    expiresDate: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);

    const fields: CertificationFields = {
      name: args.name.trim(),
      issuer: args.issuer.trim(),
      issuedDate: blankToUndefined(args.issuedDate),
      expiresDate: blankToUndefined(args.expiresDate),
      credentialUrl: blankToUndefined(args.credentialUrl),
    };
    validateCertification(fields);

    const id = await ctx.db.insert("certifications", {
      ...fields,
      sortOrder: await nextSortOrder(ctx, "certifications"),
      status: "draft",
      updatedAt: Date.now(),
    });
    await writeAudit(ctx, {
      actorId,
      action: "certifications.create",
      entityTable: "certifications",
      entityId: id,
      changedFields: [...providedFieldNames(fields), "sortOrder", "status"],
    });
    return await ctx.db.get(id);
  },
});

export const adminUpdate = mutation({
  args: {
    id: v.id("certifications"),
    name: v.optional(v.string()),
    issuer: v.optional(v.string()),
    issuedDate: v.optional(v.string()),
    expiresDate: v.optional(v.string()),
    credentialUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    const existing = await ctx.db.get(args.id);
    if (existing === null) {
      throw new ConvexError({ field: "id", message: "was not found" });
    }

    // Validate the merged result so a partial update cannot leave an invalid combination.
    const next: CertificationFields = {
      name: keepOrTrim(args.name, existing.name),
      issuer: keepOrTrim(args.issuer, existing.issuer),
      issuedDate: keepOrClear(args.issuedDate, existing.issuedDate),
      expiresDate: keepOrClear(args.expiresDate, existing.expiresDate),
      credentialUrl: keepOrClear(args.credentialUrl, existing.credentialUrl),
    };
    validateCertification(next);

    await ctx.db.patch(args.id, { ...next, updatedAt: Date.now() });
    await writeAudit(ctx, {
      actorId,
      action: "certifications.update",
      entityTable: "certifications",
      entityId: args.id,
      changedFields: changedFieldNames(existing, next),
    });
    return await ctx.db.get(args.id);
  },
});

export const adminSetStatus = mutation({
  args: { id: v.id("certifications"), status },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await setEntryStatus(ctx, actorId, "certifications", args.id, args.status);
  },
});

export const adminMove = mutation({
  args: { id: v.id("certifications"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await moveEntryAudited(ctx, actorId, "certifications", args.id, args.direction);
  },
});

export const adminRemove = mutation({
  args: { id: v.id("certifications"), confirmDelete: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const actorId = await requireAdmin(ctx);
    return await removeEntry(ctx, actorId, "certifications", args.id, args.confirmDelete);
  },
});

export const listPublished = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("certifications")
      .withIndex("by_status_sortOrder", (q) => q.eq("status", "published"))
      .collect();

    return rows.map((row) => ({
      _id: row._id,
      name: row.name,
      issuer: row.issuer,
      issuedDate: row.issuedDate,
      expiresDate: row.expiresDate,
      credentialUrl: row.credentialUrl,
    }));
  },
});
