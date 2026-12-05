import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import { adminTest, modules, OTHER_ID, useAdminAllowList } from "./helpers/admin-contract";

function technology(name: string) {
  return { name, nameKey: name.trim().toLowerCase(), slug: name.toLowerCase() };
}

describe("projectTechnologies.adminList", () => {
  useAdminAllowList();

  it.each([
    ["signed-out", undefined, "Unauthenticated"],
    ["non-admin", OTHER_ID, "Forbidden"],
  ] as const)("denies a %s caller", async (_who, subject, error) => {
    const base = convexTest(schema, modules);
    const caller = subject === undefined ? base : base.withIdentity({ subject });
    await expect(caller.query(api.projectTechnologies.adminList, {})).rejects.toThrow(error);
  });

  it("returns an empty list when there are no technologies", async () => {
    await expect(adminTest().query(api.projectTechnologies.adminList, {})).resolves.toEqual([]);
  });

  it("lists technologies alphabetically regardless of case or creation order", async () => {
    const t = adminTest();
    await t.run(async (ctx) => {
      await ctx.db.insert("projectTechnologies", technology("TypeScript"));
      await ctx.db.insert("projectTechnologies", technology("convex"));
      await ctx.db.insert("projectTechnologies", technology("React"));
      await ctx.db.insert("projectTechnologies", technology("Astro"));
    });

    const rows = await t.query(api.projectTechnologies.adminList, {});
    expect(rows.map((row) => row.name)).toEqual(["Astro", "convex", "React", "TypeScript"]);
  });
});
