import { ConvexError } from "convex/values";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { writeAudit } from "./audit";
import { moveEntry, type MoveDirection, type OrderedDoc, type OrderedTable } from "./ordering";

type Status = OrderedDoc["status"];

export function blankToUndefined(value: string | undefined) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

// Update arguments are partial: an omitted value keeps the stored one, a blank optional value clears it.
export function keepOrTrim(next: string | undefined, current: string) {
  return next === undefined ? current : next.trim();
}

export function keepOrClear(next: string | undefined, current: string | undefined) {
  return next === undefined ? current : blankToUndefined(next);
}

export function changedFieldNames<T extends Record<string, unknown>>(
  before: Partial<T>,
  after: T,
): string[] {
  return Object.keys(after).filter(
    (field) => JSON.stringify(before[field]) !== JSON.stringify(after[field]),
  );
}

export function providedFieldNames(values: Record<string, unknown>) {
  return Object.keys(values).filter((field) => values[field] !== undefined);
}

async function requireEntry(ctx: MutationCtx, id: Id<OrderedTable>) {
  const entry = await ctx.db.get(id);
  if (entry === null) {
    throw new ConvexError({ field: "id", message: "was not found" });
  }
  return entry;
}

export async function setEntryStatus(
  ctx: MutationCtx,
  actorId: string,
  table: OrderedTable,
  id: Id<OrderedTable>,
  status: Status,
) {
  const entry = await requireEntry(ctx, id);
  const stampsPublishedAt = status === "published" && entry.publishedAt === undefined;

  const changedFields: string[] = [];
  if (entry.status !== status) {
    changedFields.push("status");
  }
  if (stampsPublishedAt) {
    changedFields.push("publishedAt");
  }

  await ctx.db.patch(id, {
    status,
    publishedAt: stampsPublishedAt ? Date.now() : entry.publishedAt,
    updatedAt: Date.now(),
  });
  await writeAudit(ctx, {
    actorId,
    action: `${table}.setStatus`,
    entityTable: table,
    entityId: id,
    changedFields,
  });
  return await ctx.db.get(id);
}

export async function moveEntryAudited(
  ctx: MutationCtx,
  actorId: string,
  table: OrderedTable,
  id: Id<OrderedTable>,
  direction: MoveDirection,
  scopeKey?: (row: OrderedDoc) => string,
) {
  await moveEntry(ctx, table, id, direction, scopeKey);
  await writeAudit(ctx, {
    actorId,
    action: `${table}.move`,
    entityTable: table,
    entityId: id,
    changedFields: ["sortOrder"],
  });
  return { ok: true as const };
}

// Only a current draft that was never published can be permanently deleted, and only when
// confirmed. Everything else is archived so it stays restorable.
export async function removeEntry(
  ctx: MutationCtx,
  actorId: string,
  table: OrderedTable,
  id: Id<OrderedTable>,
  confirmDelete: boolean | undefined,
) {
  const entry = await requireEntry(ctx, id);

  if (entry.status === "archived") {
    throw new ConvexError({ field: "status", message: "is already archived" });
  }

  if (entry.status === "draft" && entry.publishedAt === undefined) {
    if (confirmDelete !== true) {
      throw new ConvexError({
        field: "confirmDelete",
        message: "is required to permanently delete a draft",
      });
    }
    await ctx.db.delete(id);
    await writeAudit(ctx, {
      actorId,
      action: `${table}.delete`,
      entityTable: table,
      entityId: id,
      changedFields: ["_deleted"],
    });
    return { deleted: true as const };
  }

  await ctx.db.patch(id, { status: "archived", updatedAt: Date.now() });
  await writeAudit(ctx, {
    actorId,
    action: `${table}.archive`,
    entityTable: table,
    entityId: id,
    changedFields: ["status"],
  });
  return { archived: true as const };
}
