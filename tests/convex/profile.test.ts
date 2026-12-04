import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import schema from "../../convex/schema";

const modules = import.meta.glob("../../convex/**/*.ts");

const ADMIN_ID = "user_admin";
const OTHER_ID = "user_other";

const validSave = {
  displayName: "Ada Owner",
  headline: "Software engineer",
  bio: "Private draft biography text",
  links: [],
  status: "draft" as const,
};

describe("profile.getPublished", () => {
  it("returns null when no profile exists", async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.profile.getPublished, {})).resolves.toBeNull();
  });

  it.each(["draft", "review", "archived"] as const)(
    "returns null when status is %s",
    async (status) => {
      const t = convexTest(schema, modules);
      await t.run(async (ctx) => {
        await ctx.db.insert("profile", {
          key: "main",
          displayName: "Owner",
          headline: "Headline",
          bio: "Bio",
          links: [],
          status,
          updatedAt: Date.now(),
        });
      });

      await expect(t.query(api.profile.getPublished, {})).resolves.toBeNull();
    },
  );

  it("returns projected fields when profile is published", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await ctx.db.insert("profile", {
        key: "main",
        displayName: "Owner",
        headline: "Published headline",
        bio: "Published bio",
        location: "Somewhere",
        email: "owner@example.com",
        links: [{ label: "GitHub", url: "https://github.com/owner", kind: "github" }],
        status: "published",
        publishedAt: 123,
        updatedAt: Date.now(),
      });
    });

    await expect(t.query(api.profile.getPublished, {})).resolves.toEqual({
      displayName: "Owner",
      headline: "Published headline",
      bio: "Published bio",
      location: "Somewhere",
      email: "owner@example.com",
      links: [{ label: "GitHub", url: "https://github.com/owner", kind: "github" }],
      publishedAt: 123,
    });
  });
});

describe("profile admin functions", () => {
  beforeEach(() => {
    process.env.ADMIN_CLERK_USER_IDS = ADMIN_ID;
  });

  afterEach(() => {
    delete process.env.ADMIN_CLERK_USER_IDS;
  });

  const admin = () => convexTest(schema, modules).withIdentity({ subject: ADMIN_ID });

  async function counts(t: Pick<ReturnType<typeof convexTest>, "run">) {
    return t.run(async (ctx) => ({
      profiles: (await ctx.db.query("profile").collect()).length,
      audits: (await ctx.db.query("auditLogs").collect()).length,
    }));
  }

  describe("authorization", () => {
    it("rejects signed-out callers for adminGet and adminSave", async () => {
      const t = convexTest(schema, modules);
      await expect(t.query(api.profile.adminGet, {})).rejects.toThrow("Unauthenticated");
      await expect(t.mutation(api.profile.adminSave, validSave)).rejects.toThrow("Unauthenticated");
      await expect(counts(t)).resolves.toEqual({ profiles: 0, audits: 0 });
    });

    it("rejects signed-in non-admin callers for adminGet and adminSave", async () => {
      const t = convexTest(schema, modules).withIdentity({ subject: OTHER_ID });
      await expect(t.query(api.profile.adminGet, {})).rejects.toThrow("Forbidden");
      await expect(t.mutation(api.profile.adminSave, validSave)).rejects.toThrow("Forbidden");
      await expect(counts(t)).resolves.toEqual({ profiles: 0, audits: 0 });
    });
  });

  describe("adminGet", () => {
    it("returns null before the first save", async () => {
      await expect(admin().query(api.profile.adminGet, {})).resolves.toBeNull();
    });

    it("returns the full document regardless of status", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, validSave);
      await expect(t.query(api.profile.adminGet, {})).resolves.toMatchObject({
        key: "main",
        displayName: "Ada Owner",
        status: "draft",
      });
    });
  });

  describe("validation", () => {
    const invalid: Array<[string, Record<string, unknown>, string]> = [
      ["missing display name", { displayName: "   " }, "displayName"],
      ["over-length display name", { displayName: "x".repeat(101) }, "displayName"],
      ["missing headline", { headline: "" }, "headline"],
      ["over-length headline", { headline: "x".repeat(161) }, "headline"],
      ["missing bio", { bio: "" }, "bio"],
      ["over-length bio", { bio: "x".repeat(10_001) }, "bio"],
      ["over-length location", { location: "x".repeat(101) }, "location"],
      ["malformed email", { email: "not-an-email" }, "email"],
      [
        "non-https link url",
        { links: [{ label: "Site", url: "http://example.com", kind: "website" }] },
        "links[0].url",
      ],
      [
        "empty link label",
        { links: [{ label: "", url: "https://example.com", kind: "website" }] },
        "links[0].label",
      ],
    ];

    it.each(invalid)("rejects %s and stores nothing", async (_name, override, field) => {
      const t = admin();
      await expect(
        t.mutation(api.profile.adminSave, { ...validSave, ...override }),
      ).rejects.toThrow(field);
      await expect(counts(t)).resolves.toEqual({ profiles: 0, audits: 0 });
    });

    it("leaves an existing profile and the audit log untouched when a later save is invalid", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, validSave);
      await expect(
        t.mutation(api.profile.adminSave, { ...validSave, headline: "" }),
      ).rejects.toThrow("headline");

      const stored = await t.query(api.profile.adminGet, {});
      expect(stored?.headline).toBe("Software engineer");
      await expect(counts(t)).resolves.toEqual({ profiles: 1, audits: 1 });
    });
  });

  describe("singleton upsert", () => {
    it("creates the document on first save and updates the same one afterwards", async () => {
      const t = admin();
      const first = await t.mutation(api.profile.adminSave, validSave);
      const second = await t.mutation(api.profile.adminSave, {
        ...validSave,
        headline: "Staff engineer",
      });

      expect(second?._id).toBe(first?._id);
      expect(second?.headline).toBe("Staff engineer");
      expect(first?.key).toBe("main");
      expect((await counts(t)).profiles).toBe(1);
    });

    it("clears optional fields that are omitted from a later save", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, {
        ...validSave,
        location: "Toronto",
        email: "ada@example.com",
      });
      const cleared = await t.mutation(api.profile.adminSave, validSave);
      expect(cleared?.location).toBeUndefined();
      expect(cleared?.email).toBeUndefined();
    });

    it("trims text fields before storing", async () => {
      const saved = await admin().mutation(api.profile.adminSave, {
        ...validSave,
        displayName: "  Ada Owner  ",
        location: "   ",
      });
      expect(saved?.displayName).toBe("Ada Owner");
      expect(saved?.location).toBeUndefined();
    });
  });

  describe("publication timestamp", () => {
    it("is unset for drafts and stamped on the first transition to published", async () => {
      const t = admin();
      const draft = await t.mutation(api.profile.adminSave, validSave);
      expect(draft?.publishedAt).toBeUndefined();

      const published = await t.mutation(api.profile.adminSave, {
        ...validSave,
        status: "published",
      });
      expect(typeof published?.publishedAt).toBe("number");
    });

    it("stamps publishedAt when the first save is already published", async () => {
      const saved = await admin().mutation(api.profile.adminSave, {
        ...validSave,
        status: "published",
      });
      expect(typeof saved?.publishedAt).toBe("number");
    });

    it("retains the original value through archive and republish", async () => {
      const t = admin();
      await t.run(async (ctx) => {
        await ctx.db.insert("profile", {
          key: "main",
          displayName: "Ada Owner",
          headline: "Software engineer",
          bio: "Bio",
          links: [],
          status: "published",
          publishedAt: 123,
          updatedAt: 1,
        });
      });

      const archived = await t.mutation(api.profile.adminSave, {
        ...validSave,
        status: "archived",
      });
      expect(archived?.publishedAt).toBe(123);

      const republished = await t.mutation(api.profile.adminSave, {
        ...validSave,
        status: "published",
      });
      expect(republished?.publishedAt).toBe(123);
    });
  });

  describe("public visibility follows status", () => {
    it("is visible only while published", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, validSave);
      await expect(t.query(api.profile.getPublished, {})).resolves.toBeNull();

      await t.mutation(api.profile.adminSave, { ...validSave, status: "published" });
      await expect(t.query(api.profile.getPublished, {})).resolves.toMatchObject({
        displayName: "Ada Owner",
      });

      await t.mutation(api.profile.adminSave, { ...validSave, status: "review" });
      await expect(t.query(api.profile.getPublished, {})).resolves.toBeNull();
    });
  });

  describe("audit", () => {
    it("writes exactly one profile.save record per successful save", async () => {
      const t = admin();
      const created = await t.mutation(api.profile.adminSave, validSave);
      await t.mutation(api.profile.adminSave, { ...validSave, headline: "Staff engineer" });

      const rows = await t.run((ctx) => ctx.db.query("auditLogs").collect());
      expect(rows).toHaveLength(2);
      for (const row of rows) {
        expect(row).toMatchObject({
          actorId: ADMIN_ID,
          action: "profile.save",
          entityTable: "profile",
          entityId: created?._id,
        });
      }
    });

    it("records the fields provided on create and only the changed fields on update", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, validSave);
      await t.mutation(api.profile.adminSave, { ...validSave, headline: "Staff engineer" });
      await t.mutation(api.profile.adminSave, {
        ...validSave,
        headline: "Staff engineer",
        status: "published",
      });

      const rows = await t.run((ctx) => ctx.db.query("auditLogs").collect());
      expect(rows.map((row) => row.changedFields)).toEqual([
        ["displayName", "headline", "bio", "links", "status"],
        ["headline"],
        ["status", "publishedAt"],
      ]);
    });

    it("never stores field values in the audit log", async () => {
      const t = admin();
      await t.mutation(api.profile.adminSave, {
        ...validSave,
        email: "ada.private@example.com",
        links: [{ label: "Site", url: "https://private.example.com", kind: "website" }],
      });

      const rows = await t.run((ctx) => ctx.db.query("auditLogs").collect());
      const serialized = JSON.stringify(rows);
      expect(serialized).not.toContain("Private draft biography text");
      expect(serialized).not.toContain("ada.private@example.com");
      expect(serialized).not.toContain("private.example.com");
      expect(serialized).not.toContain("Software engineer");
    });
  });
});
