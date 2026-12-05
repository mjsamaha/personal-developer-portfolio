import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import { adminTest, modules, OTHER_ID, useAdminAllowList } from "./helpers/admin-contract";

function category(name: string, sortOrder: number) {
  return { name, nameKey: name.toLowerCase(), slug: name.toLowerCase(), sortOrder };
}

describe("projectCategories.adminList", () => {
  useAdminAllowList();

  it.each([
    ["signed-out", undefined, "Unauthenticated"],
    ["non-admin", OTHER_ID, "Forbidden"],
  ] as const)("denies a %s caller", async (_who, subject, error) => {
    const base = convexTest(schema, modules);
    const caller = subject === undefined ? base : base.withIdentity({ subject });
    await expect(caller.query(api.projectCategories.adminList, {})).rejects.toThrow(error);
  });

  it("returns an empty list when there are no categories", async () => {
    await expect(adminTest().query(api.projectCategories.adminList, {})).resolves.toEqual([]);
  });

  it("orders by saved position, then creation time for equal positions", async () => {
    const t = adminTest();
    await t.run(async (ctx) => {
      await ctx.db.insert("projectCategories", category("Library", 5));
      await ctx.db.insert("projectCategories", category("Tie A", 1));
      await ctx.db.insert("projectCategories", category("Tie B", 1));
      await ctx.db.insert("projectCategories", category("Web", 0));
    });

    const rows = await t.query(api.projectCategories.adminList, {});
    expect(rows.map((row) => row.name)).toEqual(["Web", "Tie A", "Tie B", "Library"]);
  });
});
