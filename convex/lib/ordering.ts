import { ConvexError } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export type OrderedTable = "experiences" | "education" | "skills" | "certifications" | "projects";
export type OrderedDoc = Doc<OrderedTable>;
export type MoveDirection = "up" | "down";

// Matches the public order: saved position first, creation time for equal positions.
export function compareAdminOrder(
  a: Pick<OrderedDoc, "sortOrder" | "_creationTime">,
  b: Pick<OrderedDoc, "sortOrder" | "_creationTime">,
) {
  return a.sortOrder - b.sortOrder || a._creationTime - b._creationTime;
}

// The table argument fixes the document type for callers, e.g. Doc<"skills">[] for "skills".
export async function listInAdminOrder<T extends OrderedTable>(
  ctx: QueryCtx | MutationCtx,
  table: T,
  status?: OrderedDoc["status"],
): Promise<Doc<T>[]> {
  const source: OrderedTable = table;
  const rows: OrderedDoc[] =
    status === undefined
      ? await ctx.db.query(source).collect()
      : await ctx.db
          .query(source)
          .withIndex("by_status_sortOrder", (q) => q.eq("status", status))
          .collect();
  return rows.sort(compareAdminOrder) as unknown as Doc<T>[];
}

// New entries go last across the whole table, which also makes them last in their category.
export async function nextSortOrder(ctx: QueryCtx | MutationCtx, table: OrderedTable) {
  const rows: OrderedDoc[] = await ctx.db.query(table).collect();
  return rows.length === 0 ? 0 : Math.max(...rows.map((row) => row.sortOrder)) + 1;
}

// Moves one entry past its nearest neighbor inside the same scope (the whole table unless
// scopeKey narrows it, e.g. a skill category). Rows from other scopes keep their relative order.
export async function moveEntry(
  ctx: MutationCtx,
  table: OrderedTable,
  id: Id<OrderedTable>,
  direction: MoveDirection,
  scopeKey?: (row: OrderedDoc) => string,
) {
  const rows = await listInAdminOrder(ctx, table);
  const index = rows.findIndex((row) => row._id === id);
  if (index === -1) {
    throw new ConvexError({ field: "id", message: "was not found" });
  }

  const scope = scopeKey?.(rows[index]);
  const inScope = (row: OrderedDoc) => scopeKey === undefined || scopeKey(row) === scope;
  const step = direction === "up" ? -1 : 1;
  let neighborIndex = index + step;
  while (neighborIndex >= 0 && neighborIndex < rows.length && !inScope(rows[neighborIndex])) {
    neighborIndex += step;
  }
  if (neighborIndex < 0 || neighborIndex >= rows.length) {
    throw new ConvexError({
      field: "direction",
      message: direction === "up" ? "is already first" : "is already last",
    });
  }

  const reordered = [...rows];
  [reordered[index], reordered[neighborIndex]] = [reordered[neighborIndex], reordered[index]];

  // Swapping values is only safe when every position is distinct; with ties the swap could be a
  // no-op or land among equal rows, so renumber the whole table in the new order instead.
  const distinct = rows.every((row, i) => i === 0 || rows[i - 1].sortOrder < row.sortOrder);
  const nextValues = new Map<Id<OrderedTable>, number>();
  if (distinct) {
    nextValues.set(rows[index]._id, rows[neighborIndex].sortOrder);
    nextValues.set(rows[neighborIndex]._id, rows[index].sortOrder);
  } else {
    reordered.forEach((row, position) => nextValues.set(row._id, position));
  }

  const now = Date.now();
  for (const row of rows) {
    const sortOrder = nextValues.get(row._id);
    if (sortOrder !== undefined && sortOrder !== row.sortOrder) {
      await ctx.db.patch(row._id, { sortOrder, updatedAt: now });
    }
  }
}
