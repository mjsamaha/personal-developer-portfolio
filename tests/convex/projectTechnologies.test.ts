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

describe("projectTechnologies writes", () => {
  useAdminAllowList();

  async function projectUsing(
    t: ReturnType<typeof adminTest>,
    technologyId: Id<"projectTechnologies">,
  ) {
    const category = await t.mutation(api.projectCategories.adminCreate, { name: "Web" });
    return must(
      await t.mutation(api.projects.adminCreate, {
        title: "Uses technology",
        summary: "Summary",
        description: "Description",
        stage: "released",
        categoryId: must(category)._id,
        technologyIds: [technologyId],
      }),
    );
  }

  it.each([
    ["signed-out", undefined, "Unauthenticated"],
    ["non-admin", OTHER_ID, "Forbidden"],
  ] as const)("denies a %s caller for every write", async (_who, subject, error) => {
    const admin = adminTest();
    const created = must(
      await admin.mutation(api.projectTechnologies.adminCreate, { name: "React" }),
    );
    const base = convexTest(schema, modules);
    const caller = subject === undefined ? base : base.withIdentity({ subject });
    const id = created._id;

    await expect(
      caller.mutation(api.projectTechnologies.adminCreate, { name: "New" }),
    ).rejects.toThrow(error);
    await expect(
      caller.mutation(api.projectTechnologies.adminUpdate, { id, name: "Changed" }),
    ).rejects.toThrow(error);
    await expect(caller.mutation(api.projectTechnologies.adminRemove, { id })).rejects.toThrow(
      error,
    );

    expect(await admin.query(api.projectTechnologies.adminList, {})).toEqual([created]);
    expect(await auditRows(admin)).toHaveLength(1);
  });

  it("creates with a trimmed name and a proposed slug", async () => {
    const t = adminTest();
    const created = must(
      await t.mutation(api.projectTechnologies.adminCreate, { name: "  Next.js " }),
    );
    expect(created).toMatchObject({ name: "Next.js", nameKey: "next.js", slug: "next-js" });
  });

  it.each([
    ["a blank name", { name: " " }, "name"],
    ["an over-length name", { name: "x".repeat(61) }, "name"],
    ["an invalid slug", { name: "Ok", slug: "Bad Slug" }, "slug"],
    ["a duplicate name in another case", { name: "REACT", slug: "other" }, "name"],
    ["a duplicate slug", { name: "Other", slug: "react" }, "slug"],
  ])("rejects %s without storing or auditing", async (_name, args, field) => {
    const t = adminTest();
    await t.mutation(api.projectTechnologies.adminCreate, { name: "React" });
    const auditBefore = await auditRows(t);

    await expect(t.mutation(api.projectTechnologies.adminCreate, args)).rejects.toThrow(field);
    expect(await t.query(api.projectTechnologies.adminList, {})).toHaveLength(1);
    expect(await auditRows(t)).toEqual(auditBefore);
  });

  it("renames without changing the slug and rejects collisions with others only", async () => {
    const t = adminTest();
    const react = must(await t.mutation(api.projectTechnologies.adminCreate, { name: "React" }));
    await t.mutation(api.projectTechnologies.adminCreate, { name: "Astro" });

    const renamed = must(
      await t.mutation(api.projectTechnologies.adminUpdate, { id: react._id, name: "React 19" }),
    );
    expect(renamed).toMatchObject({ name: "React 19", nameKey: "react 19", slug: "react" });
    await expect(
      t.mutation(api.projectTechnologies.adminUpdate, { id: react._id, name: "astro" }),
    ).rejects.toThrow("name");
    await expect(
      t.mutation(api.projectTechnologies.adminUpdate, { id: react._id, slug: "astro" }),
    ).rejects.toThrow("slug");
    await t.mutation(api.projectTechnologies.adminUpdate, { id: react._id, name: "REACT 19" });
  });

  it.each(["draft", "published", "archived"] as const)(
    "refuses deletion while a %s project uses the technology",
    async (status) => {
      const t = adminTest();
      const react = must(await t.mutation(api.projectTechnologies.adminCreate, { name: "React" }));
      const project = await projectUsing(t, react._id);
      await t.mutation(api.projects.adminSetStatus, { id: project._id, status });
      const auditBefore = await auditRows(t);

      await expect(
        t.mutation(api.projectTechnologies.adminRemove, { id: react._id }),
      ).rejects.toThrow("in use");
      expect(await t.query(api.projectTechnologies.adminList, {})).toHaveLength(1);
      expect(await auditRows(t)).toEqual(auditBefore);
    },
  );

  it("deletes an unused technology, including one a project stopped using", async () => {
    const t = adminTest();
    const react = must(await t.mutation(api.projectTechnologies.adminCreate, { name: "React" }));
    const spare = must(await t.mutation(api.projectTechnologies.adminCreate, { name: "Spare" }));
    const project = await projectUsing(t, react._id);

    await expect(
      t.mutation(api.projectTechnologies.adminRemove, { id: spare._id }),
    ).resolves.toEqual({ deleted: true });
    await t.mutation(api.projects.adminUpdate, { id: project._id, technologyIds: [] });
    await t.mutation(api.projectTechnologies.adminRemove, { id: react._id });
    expect(await t.query(api.projectTechnologies.adminList, {})).toEqual([]);
  });

  it("audits each write once with actor, entity, and field names only, and rejects leave none", async () => {
    const t = adminTest();
    const base = convexTest(schema, modules);
    const audit = (action: string, changedFields: string[], id: string) => ({
      actorId: "user_admin",
      action,
      entityTable: "projectTechnologies",
      entityId: id,
      changedFields,
    });

    const tech = await expectOneAudit(
      t,
      () => t.mutation(api.projectTechnologies.adminCreate, { name: "Secret Tech" }),
      {
        ...audit("projectTechnologies.create", ["name", "slug"], ""),
        entityId: (result: { _id: string } | null) => must(result)._id,
      },
    );
    const id = must(tech)._id;
    await expectOneAudit(
      t,
      () => t.mutation(api.projectTechnologies.adminUpdate, { id, name: "Renamed Secret" }),
      audit("projectTechnologies.update", ["name"], id),
    );

    await expectRejectedWithoutAudit(
      t,
      () => t.mutation(api.projectTechnologies.adminCreate, { name: "renamed secret" }),
      "name",
    );
    await expectRejectedWithoutAudit(
      t,
      () => base.mutation(api.projectTechnologies.adminRemove, { id }),
      "Unauthenticated",
    );

    await expectOneAudit(
      t,
      () => t.mutation(api.projectTechnologies.adminRemove, { id }),
      audit("projectTechnologies.delete", ["_deleted"], id),
    );
    await expectNoValuesInAudit(t, ["Secret", "secret"]);
  });
});
