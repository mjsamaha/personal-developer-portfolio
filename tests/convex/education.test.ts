import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");

type Status = "draft" | "review" | "published" | "archived";

function entry(institution: string, sortOrder: number, status: Status) {
  return { institution, credential: "BSc", sortOrder, status, updatedAt: 1 };
}

describe("education.listPublished", () => {
  it("returns nothing when no entry is published", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("education", entry("Draft U", 0, "draft"));
    });
    await expect(t.query(api.education.listPublished, {})).resolves.toEqual([]);
  });

  it("returns only published entries ordered by sortOrder then creation time", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("education", entry("Late", 5, "published"));
      await ctx.db.insert("education", entry("Tie A", 1, "published"));
      await ctx.db.insert("education", entry("Tie B", 1, "published"));
      await ctx.db.insert("education", entry("First", 0, "published"));
      await ctx.db.insert("education", entry("Hidden draft", 0, "draft"));
      await ctx.db.insert("education", entry("Hidden review", 1, "review"));
      await ctx.db.insert("education", entry("Hidden archived", 2, "archived"));
    });

    const rows = await t.query(api.education.listPublished, {});
    expect(rows.map((row) => row.institution)).toEqual(["First", "Tie A", "Tie B", "Late"]);
  });

  it("returns only the public projection", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("education", {
        ...entry("State University", 0, "published"),
        field: "Computer Science",
        startDate: "2014-09",
        endDate: "2018-06",
        summary: "Thesis on compilers",
        publishedAt: 10,
      });
    });

    const rows = await t.query(api.education.listPublished, {});
    expect(rows).toEqual([
      {
        _id: expect.any(String),
        institution: "State University",
        credential: "BSc",
        field: "Computer Science",
        startDate: "2014-09",
        endDate: "2018-06",
        summary: "Thesis on compilers",
      },
    ]);
  });
});
