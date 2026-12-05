import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import schema from "../../convex/schema";
import {
  adminTest,
  auditRows,
  modules,
  must,
  OTHER_ID,
  useAdminAllowList,
} from "./helpers/admin-contract";
import {
  expectNoValuesInAudit,
  expectOneAudit,
  expectRejectedWithoutAudit,
} from "./helpers/audit-assertions";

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

describe("projectCategories writes", () => {
  useAdminAllowList();

  const projectArgs = (categoryId: Id<"projectCategories">) => ({
    title: "Uses category",
    summary: "Summary",
    description: "Description",
    stage: "released" as const,
    categoryId,
  });

  it.each([
    ["signed-out", undefined, "Unauthenticated"],
    ["non-admin", OTHER_ID, "Forbidden"],
  ] as const)("denies a %s caller for every write", async (_who, subject, error) => {
    const admin = adminTest();
    const created = must(await admin.mutation(api.projectCategories.adminCreate, { name: "Web" }));
    const base = convexTest(schema, modules);
    const caller = subject === undefined ? base : base.withIdentity({ subject });
    const id = created._id;

    await expect(
      caller.mutation(api.projectCategories.adminCreate, { name: "New" }),
    ).rejects.toThrow(error);
    await expect(
      caller.mutation(api.projectCategories.adminUpdate, { id, name: "Changed" }),
    ).rejects.toThrow(error);
    await expect(
      caller.mutation(api.projectCategories.adminMove, { id, direction: "down" }),
    ).rejects.toThrow(error);
    await expect(caller.mutation(api.projectCategories.adminRemove, { id })).rejects.toThrow(error);

    expect(await admin.query(api.projectCategories.adminList, {})).toEqual([created]);
    expect(await auditRows(admin)).toHaveLength(1);
  });

  it("creates with a trimmed name, a proposed slug, and the next position", async () => {
    const t = adminTest();
    const first = must(await t.mutation(api.projectCategories.adminCreate, { name: "  Web App " }));
    const second = must(
      await t.mutation(api.projectCategories.adminCreate, { name: "Library", slug: "libs" }),
    );
    expect(first).toMatchObject({
      name: "Web App",
      nameKey: "web app",
      slug: "web-app",
      sortOrder: 0,
    });
    expect(second).toMatchObject({ slug: "libs", sortOrder: 1 });
  });

  it.each([
    ["a blank name", { name: "  " }, "name"],
    ["an over-length name", { name: "x".repeat(61) }, "name"],
    ["a name with no usable slug", { name: "日本語" }, "slug"],
    ["an invalid slug", { name: "Ok", slug: "Not Valid" }, "slug"],
    ["a duplicate name in another case", { name: "WEB", slug: "other" }, "name"],
    ["a duplicate slug", { name: "Other", slug: "web" }, "slug"],
  ])("rejects %s without storing or auditing", async (_name, args, field) => {
    const t = adminTest();
    await t.mutation(api.projectCategories.adminCreate, { name: "Web" });
    const auditBefore = await auditRows(t);

    await expect(t.mutation(api.projectCategories.adminCreate, args)).rejects.toThrow(field);
    expect(await t.query(api.projectCategories.adminList, {})).toHaveLength(1);
    expect(await auditRows(t)).toEqual(auditBefore);
  });

  it("renames without changing the slug, and rejects collisions with other categories only", async () => {
    const t = adminTest();
    const web = must(await t.mutation(api.projectCategories.adminCreate, { name: "Web" }));
    await t.mutation(api.projectCategories.adminCreate, { name: "Library" });

    const renamed = must(
      await t.mutation(api.projectCategories.adminUpdate, { id: web._id, name: "Web apps" }),
    );
    expect(renamed).toMatchObject({ name: "Web apps", nameKey: "web apps", slug: "web" });

    await expect(
      t.mutation(api.projectCategories.adminUpdate, { id: web._id, name: "library" }),
    ).rejects.toThrow("name");
    await expect(
      t.mutation(api.projectCategories.adminUpdate, { id: web._id, slug: "library" }),
    ).rejects.toThrow("slug");
    // Keeping its own values is not a collision.
    await t.mutation(api.projectCategories.adminUpdate, { id: web._id, name: "WEB APPS" });
  });

  it("shows a rename on published projects", async () => {
    const t = adminTest();
    const web = must(await t.mutation(api.projectCategories.adminCreate, { name: "Web" }));
    const project = must(await t.mutation(api.projects.adminCreate, projectArgs(web._id)));
    await t.mutation(api.projects.adminSetStatus, { id: project._id, status: "published" });
    await t.mutation(api.projectCategories.adminUpdate, { id: web._id, name: "Web applications" });

    const { projects, options } = await t.query(api.projects.listPublished, {});
    expect(projects[0].category.name).toBe("Web applications");
    expect(options.categories.map((option) => option.name)).toEqual(["Web applications"]);
  });

  it("swaps with the correct neighbor and rejects a move past either end", async () => {
    const t = adminTest();
    const a = must(await t.mutation(api.projectCategories.adminCreate, { name: "A" }));
    const b = must(await t.mutation(api.projectCategories.adminCreate, { name: "B" }));
    const c = must(await t.mutation(api.projectCategories.adminCreate, { name: "C" }));
    const order = async () =>
      (await t.query(api.projectCategories.adminList, {})).map((row) => row.name);

    await t.mutation(api.projectCategories.adminMove, { id: c._id, direction: "up" });
    expect(await order()).toEqual(["A", "C", "B"]);
    await t.mutation(api.projectCategories.adminMove, { id: a._id, direction: "down" });
    expect(await order()).toEqual(["C", "A", "B"]);

    const auditBefore = await auditRows(t);
    await expect(
      t.mutation(api.projectCategories.adminMove, { id: c._id, direction: "up" }),
    ).rejects.toThrow("already first");
    await expect(
      t.mutation(api.projectCategories.adminMove, { id: b._id, direction: "down" }),
    ).rejects.toThrow("already last");
    expect(await auditRows(t)).toEqual(auditBefore);
  });

  it("really moves categories that share a position", async () => {
    const t = adminTest();
    const ids = await t.run(async (ctx) => [
      await ctx.db.insert("projectCategories", category("A", 3)),
      await ctx.db.insert("projectCategories", category("B", 3)),
      await ctx.db.insert("projectCategories", category("C", 3)),
    ]);

    await t.mutation(api.projectCategories.adminMove, { id: ids[2], direction: "up" });
    const rows = await t.query(api.projectCategories.adminList, {});
    expect(rows.map((row) => row.name)).toEqual(["A", "C", "B"]);
    expect(new Set(rows.map((row) => row.sortOrder)).size).toBe(3);
  });

  it.each(["draft", "review", "published", "archived"] as const)(
    "refuses deletion while a %s project uses the category",
    async (status) => {
      const t = adminTest();
      const web = must(await t.mutation(api.projectCategories.adminCreate, { name: "Web" }));
      const project = must(await t.mutation(api.projects.adminCreate, projectArgs(web._id)));
      await t.mutation(api.projects.adminSetStatus, { id: project._id, status });
      const auditBefore = await auditRows(t);

      await expect(t.mutation(api.projectCategories.adminRemove, { id: web._id })).rejects.toThrow(
        "in use",
      );
      expect(await t.query(api.projectCategories.adminList, {})).toHaveLength(1);
      expect(await auditRows(t)).toEqual(auditBefore);
    },
  );

  it("deletes an unused category and audits once; deleting a used one's project frees it", async () => {
    const t = adminTest();
    const web = must(await t.mutation(api.projectCategories.adminCreate, { name: "Web" }));
    const spare = must(await t.mutation(api.projectCategories.adminCreate, { name: "Spare" }));
    const project = must(await t.mutation(api.projects.adminCreate, projectArgs(web._id)));

    await expect(t.mutation(api.projectCategories.adminRemove, { id: spare._id })).resolves.toEqual(
      { deleted: true },
    );
    await t.mutation(api.projects.adminRemove, { id: project._id, confirmDelete: true });
    await t.mutation(api.projectCategories.adminRemove, { id: web._id });

    expect(await t.query(api.projectCategories.adminList, {})).toEqual([]);
  });

  it("audits each write once with actor, entity, and field names only, and rejects leave none", async () => {
    const t = adminTest();
    const base = convexTest(schema, modules);
    const audit = (action: string, changedFields: string[], id: string) => ({
      actorId: "user_admin",
      action,
      entityTable: "projectCategories",
      entityId: id,
      changedFields,
    });
    const auditCreate = (changedFields: string[]) => ({
      ...audit("projectCategories.create", changedFields, ""),
      entityId: (result: { _id: string } | null) => must(result)._id,
    });

    const web = must(
      await expectOneAudit(
        t,
        () => t.mutation(api.projectCategories.adminCreate, { name: "Secret Name" }),
        auditCreate(["name", "slug", "sortOrder"]),
      ),
    );
    await expectOneAudit(
      t,
      () => t.mutation(api.projectCategories.adminCreate, { name: "Other" }),
      auditCreate(["name", "slug", "sortOrder"]),
    );
    await expectOneAudit(
      t,
      () => t.mutation(api.projectCategories.adminUpdate, { id: web._id, name: "Renamed Secret" }),
      audit("projectCategories.update", ["name"], web._id),
    );
    await expectOneAudit(
      t,
      () => t.mutation(api.projectCategories.adminMove, { id: web._id, direction: "down" }),
      audit("projectCategories.move", ["sortOrder"], web._id),
    );

    await expectRejectedWithoutAudit(
      t,
      () => t.mutation(api.projectCategories.adminMove, { id: web._id, direction: "down" }),
      "already last",
    );
    await expectRejectedWithoutAudit(
      t,
      () => t.mutation(api.projectCategories.adminCreate, { name: "OTHER" }),
      "name",
    );
    await expectRejectedWithoutAudit(
      t,
      () => base.mutation(api.projectCategories.adminRemove, { id: web._id }),
      "Unauthenticated",
    );

    await expectOneAudit(
      t,
      () => t.mutation(api.projectCategories.adminRemove, { id: web._id }),
      audit("projectCategories.delete", ["_deleted"], web._id),
    );
    await expectNoValuesInAudit(t, ["Secret", "secret"]);
  });
});
