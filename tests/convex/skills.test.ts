import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import schema from "../../convex/schema";
import {
  adminTest,
  auditRows,
  describeAdminContract,
  must,
  tableRows,
  useAdminAllowList,
} from "./helpers/admin-contract";
import { skillsHarness } from "./helpers/harnesses";

const modules = import.meta.glob("../../convex/**/*.ts");

type Status = "draft" | "review" | "published" | "archived";

function entry(name: string, sortOrder: number, status: Status, group = "Languages") {
  return { name, group, sortOrder, status, updatedAt: 1 };
}

describe("skills.listPublished", () => {
  it("returns nothing when no skill is published", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("skills", entry("Draft skill", 0, "draft"));
    });
    await expect(t.query(api.skills.listPublished, {})).resolves.toEqual([]);
  });

  it("returns only published skills ordered by sortOrder then creation time", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("skills", entry("Late", 5, "published"));
      await ctx.db.insert("skills", entry("Tie A", 1, "published"));
      await ctx.db.insert("skills", entry("Tie B", 1, "published"));
      await ctx.db.insert("skills", entry("First", 0, "published"));
      await ctx.db.insert("skills", entry("Hidden draft", 0, "draft"));
      await ctx.db.insert("skills", entry("Hidden review", 1, "review"));
      await ctx.db.insert("skills", entry("Hidden archived", 2, "archived"));
    });

    const rows = await t.query(api.skills.listPublished, {});
    expect(rows.map((row) => row.name)).toEqual(["First", "Tie A", "Tie B", "Late"]);
  });

  it("exposes nothing from a group that only has unpublished skills", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("skills", entry("Go", 0, "published", "Languages"));
      await ctx.db.insert("skills", entry("Terraform", 1, "draft", "Secret group"));
    });

    const rows = await t.query(api.skills.listPublished, {});
    expect(rows.map((row) => row.group)).toEqual(["Languages"]);
  });

  it("returns only the public projection, including creation time for grouping", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("skills", { ...entry("Go", 3, "published"), publishedAt: 10 });
    });

    const rows = await t.query(api.skills.listPublished, {});
    expect(rows).toEqual([
      {
        _id: expect.any(String),
        _creationTime: expect.any(Number),
        name: "Go",
        group: "Languages",
      },
    ]);
  });
});

describeAdminContract(skillsHarness);

describe("skills category handling", () => {
  useAdminAllowList();

  async function seedGroups(t: ReturnType<typeof adminTest>, groups: Array<[string, string]>) {
    const created: Record<string, string> = {};
    await t.run(async (ctx) => {
      for (const [index, [name, group]] of groups.entries()) {
        created[name] = await ctx.db.insert("skills", entry(name, index, "published", group));
      }
    });
    return created;
  }

  async function order(t: ReturnType<typeof adminTest>) {
    return (await t.query(api.skills.adminList, {})).map((row) => row.name);
  }

  it("moves within a normalized category past intervening categories", async () => {
    const t = adminTest();
    const id = await seedGroups(t, [
      ["a1", "Languages"],
      ["x", "Tools"],
      ["a2", "  languages "],
      ["y", "Tools"],
      ["a3", "LANGUAGES"],
    ]);

    await t.mutation(api.skills.adminMove, { id: id.a2 as Id<"skills">, direction: "up" });
    expect(await order(t)).toEqual(["a2", "x", "a1", "y", "a3"]);

    await t.mutation(api.skills.adminMove, { id: id.a3 as Id<"skills">, direction: "up" });
    expect(await order(t)).toEqual(["a2", "x", "a3", "y", "a1"]);

    await t.mutation(api.skills.adminMove, { id: id.y as Id<"skills">, direction: "up" });
    expect(await order(t)).toEqual(["a2", "y", "a3", "x", "a1"]);
  });

  it("rejects a move past the first or last member of its own category", async () => {
    const t = adminTest();
    const id = await seedGroups(t, [
      ["t1", "Tools"],
      ["l1", "Languages"],
      ["t2", "Tools"],
      ["l2", "Languages"],
    ]);
    const before = await tableRows(t, "skills");

    await expect(
      t.mutation(api.skills.adminMove, { id: id.l1 as Id<"skills">, direction: "up" }),
    ).rejects.toThrow("already first");
    await expect(
      t.mutation(api.skills.adminMove, { id: id.t2 as Id<"skills">, direction: "down" }),
    ).rejects.toThrow("already last");
    expect(await tableRows(t, "skills")).toEqual(before);
    expect(await auditRows(t)).toHaveLength(0);
  });

  it("stays tie-safe when equal positions straddle another category", async () => {
    const t = adminTest();
    const id: Record<string, string> = {};
    await t.run(async (ctx) => {
      id.a = await ctx.db.insert("skills", entry("a", 1, "published", "Languages"));
      id.x = await ctx.db.insert("skills", entry("x", 1, "published", "Tools"));
      id.b = await ctx.db.insert("skills", entry("b", 2, "published", "Languages"));
    });

    await t.mutation(api.skills.adminMove, { id: id.b as Id<"skills">, direction: "up" });
    expect(await order(t)).toEqual(["b", "x", "a"]);
  });

  it("introduces a category by editing the group, with no category table", async () => {
    const t = adminTest();
    const created = must(await skillsHarness.create(t, { group: "Brand new group" }));
    await skillsHarness.setStatus(t, created._id, "published");

    expect(await t.query(api.skills.listPublished, {})).toEqual([
      expect.objectContaining({ name: "Rustacean", group: "Brand new group" }),
    ]);

    const renamed = must(await skillsHarness.update(t, created._id, { group: "Renamed group" }));
    expect(renamed.group).toBe("Renamed group");
  });
});
