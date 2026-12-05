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
import { certificationsHarness } from "./helpers/harnesses";

const modules = import.meta.glob("../../convex/**/*.ts");

type Status = "draft" | "review" | "published" | "archived";

function entry(name: string, sortOrder: number, status: Status) {
  return { name, issuer: "Cloud Vendor", sortOrder, status, updatedAt: 1 };
}

describe("certifications.listPublished", () => {
  it("returns nothing when no certification is published", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("certifications", entry("Draft cert", 0, "draft"));
    });
    await expect(t.query(api.certifications.listPublished, {})).resolves.toEqual([]);
  });

  it("returns only published entries ordered by sortOrder then creation time", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("certifications", entry("Late", 5, "published"));
      await ctx.db.insert("certifications", entry("Tie A", 1, "published"));
      await ctx.db.insert("certifications", entry("Tie B", 1, "published"));
      await ctx.db.insert("certifications", entry("First", 0, "published"));
      await ctx.db.insert("certifications", entry("Hidden draft", 0, "draft"));
      await ctx.db.insert("certifications", entry("Hidden review", 1, "review"));
      await ctx.db.insert("certifications", entry("Hidden archived", 2, "archived"));
    });

    const rows = await t.query(api.certifications.listPublished, {});
    expect(rows.map((row) => row.name)).toEqual(["First", "Tie A", "Tie B", "Late"]);
  });

  it("returns only the public projection", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("certifications", {
        ...entry("Solutions Architect", 0, "published"),
        issuedDate: "2022-05",
        expiresDate: "2025-05",
        credentialUrl: "https://verify.example.com/abc",
        publishedAt: 10,
      });
    });

    const rows = await t.query(api.certifications.listPublished, {});
    expect(rows).toEqual([
      {
        _id: expect.any(String),
        name: "Solutions Architect",
        issuer: "Cloud Vendor",
        issuedDate: "2022-05",
        expiresDate: "2025-05",
        credentialUrl: "https://verify.example.com/abc",
      },
    ]);
  });
});

describeAdminContract(certificationsHarness);

describe("certifications.adminUpdate partial semantics", () => {
  useAdminAllowList();

  it("clears an optional field with a blank value and keeps the rest", async () => {
    const t = adminTest();
    const created = must(await certificationsHarness.create(t, {}));
    const updated = must(await certificationsHarness.update(t, created._id, { credentialUrl: "" }));
    expect(updated.credentialUrl).toBeUndefined();
    expect(updated.expiresDate).toBe("2026-03-01");
  });
});
