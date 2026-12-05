import { expect } from "vitest";
import type { TestConvex } from "./admin-contract";

const CONTENT_TABLES = [
  "profile",
  "experiences",
  "education",
  "skills",
  "certifications",
  "projects",
  "projectCategories",
  "projectTechnologies",
  "projectTechnologyMemberships",
] as const;

export type ExpectedAudit<T> = {
  actorId: string;
  action: string;
  entityTable: string;
  // A function lets a test name an entity that only exists after the mutation ran.
  entityId: string | ((result: T) => string);
  // Field names only; compared without regard to order.
  changedFields: string[];
};

async function auditRows(t: TestConvex) {
  return await t.run((ctx) => ctx.db.query("auditLogs").collect());
}

async function contentSnapshot(t: TestConvex) {
  return await t.run(async (ctx) => {
    const snapshot: Record<string, unknown[]> = {};
    for (const table of CONTENT_TABLES) {
      snapshot[table] = await ctx.db.query(table).collect();
    }
    return snapshot;
  });
}

// Runs a successful mutation and asserts it added exactly one matching audit record and
// left every earlier record untouched.
export async function expectOneAudit<T>(
  t: TestConvex,
  run: () => Promise<T>,
  expected: ExpectedAudit<T>,
): Promise<T> {
  const before = await auditRows(t);
  const result = await run();
  const after = await auditRows(t);

  const known = new Set(before.map((row) => row._id));
  const added = after.filter((row) => !known.has(row._id));
  expect(added).toHaveLength(1);
  expect(after.filter((row) => known.has(row._id))).toEqual(before);

  const [record] = added;
  expect(record).toMatchObject({
    actorId: expected.actorId,
    action: expected.action,
    entityTable: expected.entityTable,
    entityId:
      typeof expected.entityId === "function" ? expected.entityId(result) : expected.entityId,
  });
  expect([...(record.changedFields ?? [])].sort()).toEqual([...expected.changedFields].sort());
  return result;
}

// Runs a mutation that must be rejected and asserts it changed neither content nor the audit log.
export async function expectRejectedWithoutAudit(
  t: TestConvex,
  run: () => Promise<unknown>,
  message: string,
) {
  const contentBefore = await contentSnapshot(t);
  const auditBefore = await auditRows(t);

  await expect(run()).rejects.toThrow(message);

  expect(await contentSnapshot(t)).toEqual(contentBefore);
  expect(await auditRows(t)).toEqual(auditBefore);
}

// Audit entries may name fields but must never carry the submitted values.
export async function expectNoValuesInAudit(t: TestConvex, values: Array<string | undefined>) {
  const serialized = JSON.stringify(await auditRows(t));
  for (const value of values) {
    if (value) {
      expect(serialized).not.toContain(value);
    }
  }
}
