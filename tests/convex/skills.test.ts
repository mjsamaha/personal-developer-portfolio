import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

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
