import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import * as audit from "../../convex/lib/audit";
import schema from "../../convex/schema";
import { ADMIN_ID, adminTest, must, OTHER_ID, useAdminAllowList } from "./helpers/admin-contract";
import {
  expectNoValuesInAudit,
  expectOneAudit,
  expectRejectedWithoutAudit,
} from "./helpers/audit-assertions";
import {
  certificationsHarness,
  educationHarness,
  experiencesHarness,
  skillsHarness,
} from "./helpers/harnesses";

const modules = import.meta.glob("../../convex/**/*.ts");

describe("writeAudit", () => {
  it("inserts a record with all provided fields", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await audit.writeAudit(ctx, {
        actorId: "user_admin",
        action: "update",
        entityTable: "projects",
        entityId: "abc123",
        summary: "Changed title",
        changedFields: ["title"],
      });
    });

    const rows = await t.run((ctx) => ctx.db.query("auditLogs").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      actorId: "user_admin",
      action: "update",
      entityTable: "projects",
      entityId: "abc123",
      summary: "Changed title",
      changedFields: ["title"],
    });
  });

  it("allows summary and changedFields to be omitted", async () => {
    const t = convexTest(schema, modules);
    await t.run(async (ctx) => {
      await audit.writeAudit(ctx, {
        actorId: "user_admin",
        action: "create",
        entityTable: "projects",
        entityId: "def456",
      });
    });

    const rows = await t.run((ctx) => ctx.db.query("auditLogs").collect());
    expect(rows).toHaveLength(1);
    expect(rows[0].summary).toBeUndefined();
    expect(rows[0].changedFields).toBeUndefined();
  });

  it("exports no update or delete helper", () => {
    expect(Object.keys(audit)).toEqual(["writeAudit"]);
  });
});

describe("profile.save audit", () => {
  useAdminAllowList();

  const validSave = {
    displayName: "Ada Owner",
    headline: "Software engineer",
    bio: "A long private biography",
    email: "ada.private@example.com",
    links: [{ label: "Site", url: "https://private.example.com", kind: "website" as const }],
    status: "draft" as const,
  };

  it("writes one record per successful save, naming fields only", async () => {
    const t = adminTest();
    const created = await expectOneAudit(t, () => t.mutation(api.profile.adminSave, validSave), {
      actorId: ADMIN_ID,
      action: "profile.save",
      entityTable: "profile",
      entityId: (result) => must(result)._id,
      changedFields: ["displayName", "headline", "bio", "email", "links", "status"],
    });

    await expectOneAudit(
      t,
      () => t.mutation(api.profile.adminSave, { ...validSave, headline: "Staff engineer" }),
      {
        actorId: ADMIN_ID,
        action: "profile.save",
        entityTable: "profile",
        entityId: must(created)._id,
        changedFields: ["headline"],
      },
    );
    await expectNoValuesInAudit(t, [
      validSave.bio,
      validSave.email,
      "private.example.com",
      "Staff engineer",
    ]);
  });

  it("writes nothing for validation, signed-out and non-admin rejections", async () => {
    const base = convexTest(schema, modules);
    const admin = base.withIdentity({ subject: ADMIN_ID });
    await admin.mutation(api.profile.adminSave, validSave);

    await expectRejectedWithoutAudit(
      base,
      () => admin.mutation(api.profile.adminSave, { ...validSave, headline: "" }),
      "headline",
    );
    await expectRejectedWithoutAudit(
      base,
      () => base.mutation(api.profile.adminSave, validSave),
      "Unauthenticated",
    );
    await expectRejectedWithoutAudit(
      base,
      () => base.withIdentity({ subject: OTHER_ID }).mutation(api.profile.adminSave, validSave),
      "Forbidden",
    );
  });
});

describe.each(
  [experiencesHarness, educationHarness, skillsHarness, certificationsHarness].map(
    (harness) => [harness.table, harness] as const,
  ),
)("%s audit", (_table, h) => {
  useAdminAllowList();

  const expectedBase = { actorId: ADMIN_ID, entityTable: h.table };

  it("writes exactly one record for each kind of successful action", async () => {
    const t = adminTest();
    const created = must(
      await expectOneAudit(t, () => h.create(t, h.validCreate), {
        ...expectedBase,
        action: `${h.table}.create`,
        entityId: (result) => must(result)._id,
        changedFields: [...Object.keys(h.validCreate), "sortOrder", "status"],
      }),
    );
    const id = created._id;
    const neighbor = await h.seed(t, { sortOrder: 10, status: "draft" });

    await expectOneAudit(t, () => h.update(t, id, { [h.update1.field]: h.update1.value }), {
      ...expectedBase,
      action: `${h.table}.update`,
      entityId: id,
      changedFields: [h.update1.field],
    });
    await expectOneAudit(t, () => h.setStatus(t, id, "published"), {
      ...expectedBase,
      action: `${h.table}.setStatus`,
      entityId: id,
      changedFields: ["status", "publishedAt"],
    });
    await expectOneAudit(t, () => h.setStatus(t, id, "review"), {
      ...expectedBase,
      action: `${h.table}.setStatus`,
      entityId: id,
      changedFields: ["status"],
    });
    await expectOneAudit(t, () => h.move(t, id, "down"), {
      ...expectedBase,
      action: `${h.table}.move`,
      entityId: id,
      changedFields: ["sortOrder"],
    });
    await expectOneAudit(t, () => h.remove(t, id, true), {
      ...expectedBase,
      action: `${h.table}.archive`,
      entityId: id,
      changedFields: ["status"],
    });
    await expectOneAudit(t, () => h.remove(t, neighbor, true), {
      ...expectedBase,
      action: `${h.table}.delete`,
      entityId: neighbor,
      changedFields: ["_deleted"],
    });
  });

  it("records one move for a swap and for a renumbering of tied rows", async () => {
    const t = adminTest();
    const a = await h.seed(t, { sortOrder: 0, status: "draft" });
    const b = await h.seed(t, { sortOrder: 1, status: "draft" });
    await expectOneAudit(t, () => h.move(t, b, "up"), {
      ...expectedBase,
      action: `${h.table}.move`,
      entityId: b,
      changedFields: ["sortOrder"],
    });
    expect((await h.list(t)).map((row) => row._id)).toEqual([b, a]);

    const tied = [
      await h.seed(t, { sortOrder: 5, status: "draft" }),
      await h.seed(t, { sortOrder: 5, status: "draft" }),
      await h.seed(t, { sortOrder: 5, status: "draft" }),
    ];
    await expectOneAudit(t, () => h.move(t, tied[2], "up"), {
      ...expectedBase,
      action: `${h.table}.move`,
      entityId: tied[2],
      changedFields: ["sortOrder"],
    });
  });

  it("keeps archive and delete outcomes distinct", async () => {
    const t = adminTest();
    const formerlyPublished = await h.seed(t, {
      sortOrder: 0,
      status: "draft",
      publishedAt: 100,
    });
    const neverPublished = await h.seed(t, { sortOrder: 1, status: "draft" });

    await expectOneAudit(t, () => h.remove(t, formerlyPublished, true), {
      ...expectedBase,
      action: `${h.table}.archive`,
      entityId: formerlyPublished,
      changedFields: ["status"],
    });
    await expectOneAudit(t, () => h.remove(t, neverPublished, true), {
      ...expectedBase,
      action: `${h.table}.delete`,
      entityId: neverPublished,
      changedFields: ["_deleted"],
    });
  });

  it("writes no content or audit change when a call is rejected", async () => {
    const base = convexTest(schema, modules);
    const admin = base.withIdentity({ subject: ADMIN_ID });
    const first = await h.seed(base, { sortOrder: 0, status: "draft" });
    const archived = await h.seed(base, { sortOrder: 1, status: "archived", publishedAt: 1 });
    const stored = must(await h.create(admin, h.validCreate));
    const [invalidCreate] = h.invalidCreates;
    const [invalidUpdate] = h.invalidUpdates;
    const other = base.withIdentity({ subject: OTHER_ID });

    await expectRejectedWithoutAudit(
      base,
      () => h.create(admin, { ...h.validCreate, ...invalidCreate[1] }),
      invalidCreate[2],
    );
    await expectRejectedWithoutAudit(
      base,
      () => h.update(admin, stored._id, invalidUpdate[1]),
      invalidUpdate[2],
    );
    await expectRejectedWithoutAudit(base, () => h.move(admin, first, "up"), "already first");
    await expectRejectedWithoutAudit(base, () => h.remove(admin, first), "confirmDelete");
    await expectRejectedWithoutAudit(
      base,
      () => h.remove(admin, archived, true),
      "already archived",
    );
    await expectRejectedWithoutAudit(
      base,
      () => h.setStatus(base, first, "published"),
      "Unauthenticated",
    );
    await expectRejectedWithoutAudit(base, () => h.remove(other, first, true), "Forbidden");
  });

  it("never records submitted field values", async () => {
    const t = adminTest();
    const created = must(await h.create(t, h.validCreate));
    await h.update(t, created._id, { [h.update1.field]: h.update1.value });
    await h.setStatus(t, created._id, "published");

    await expectNoValuesInAudit(t, [
      ...Object.values(h.validCreate).filter((value) => typeof value === "string"),
      h.update1.value,
    ]);
  });
});
