import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";
import {
  adminTest,
  describeAdminContract,
  must,
  useAdminAllowList,
} from "./helpers/admin-contract";
import { experiencesHarness } from "./helpers/harnesses";

const modules = import.meta.glob("../../convex/**/*.ts");

type Status = "draft" | "review" | "published" | "archived";

function entry(company: string, sortOrder: number, status: Status) {
  return {
    company,
    title: "Engineer",
    startDate: "2020-01",
    summary: `${company} summary`,
    sortOrder,
    status,
    updatedAt: 1,
  };
}

describe("experiences.listPublished", () => {
  it("returns nothing when no entry is published", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("experiences", entry("Draft Co", 0, "draft"));
    });
    await expect(t.query(api.experiences.listPublished, {})).resolves.toEqual([]);
  });

  it("returns only published entries ordered by sortOrder then creation time", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("experiences", entry("Late", 5, "published"));
      await ctx.db.insert("experiences", entry("Tie A", 1, "published"));
      await ctx.db.insert("experiences", entry("Tie B", 1, "published"));
      await ctx.db.insert("experiences", entry("First", 0, "published"));
      await ctx.db.insert("experiences", entry("Hidden draft", 0, "draft"));
      await ctx.db.insert("experiences", entry("Hidden review", 1, "review"));
      await ctx.db.insert("experiences", entry("Hidden archived", 2, "archived"));
    });

    const rows = await t.query(api.experiences.listPublished, {});
    expect(rows.map((row) => row.company)).toEqual(["First", "Tie A", "Tie B", "Late"]);
  });

  it("returns only the public projection", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("experiences", {
        ...entry("Acme", 0, "published"),
        location: "Remote",
        endDate: "2022-06",
        publishedAt: 10,
      });
    });

    const rows = await t.query(api.experiences.listPublished, {});
    expect(rows).toEqual([
      {
        _id: expect.any(String),
        company: "Acme",
        title: "Engineer",
        location: "Remote",
        startDate: "2020-01",
        endDate: "2022-06",
        summary: "Acme summary",
      },
    ]);
  });
});

describeAdminContract(experiencesHarness);

describe("experiences.adminUpdate partial semantics", () => {
  useAdminAllowList();

  it("clears an optional field with a blank value and keeps omitted ones", async () => {
    const t = adminTest();
    const created = must(await experiencesHarness.create(t, {}));
    const updated = must(await experiencesHarness.update(t, created._id, { location: " " }));
    expect(updated.location).toBeUndefined();
    expect(updated.endDate).toBe("2022-06");
    expect(updated.company).toBe("Acme Test Co");
  });
});
