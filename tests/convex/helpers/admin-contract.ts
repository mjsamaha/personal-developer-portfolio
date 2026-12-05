import { convexTest, type TestConvexForDataModel } from "convex-test";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { DataModel } from "../../../convex/_generated/dataModel";
import schema from "../../../convex/schema";

export const modules = import.meta.glob("../../../convex/**/*.ts");

export type Status = "draft" | "review" | "published" | "archived";
export type TestConvex = TestConvexForDataModel<DataModel>;

export type Row = {
  _id: string;
  status: Status;
  sortOrder: number;
  updatedAt: number;
  publishedAt?: number;
  [field: string]: unknown;
};

export type SeedOptions = { sortOrder: number; status: Status; publishedAt?: number };

type FieldCase = [name: string, override: Record<string, unknown>, field: string];

// Each table file supplies typed wrappers around its own functions so the shared matrix stays typed.
export type AdminHarness = {
  table: "experiences" | "education" | "skills" | "certifications";
  list: (t: TestConvex, status?: Status) => Promise<Row[]>;
  published: (t: TestConvex) => Promise<Array<{ _id: string }>>;
  create: (t: TestConvex, fields: Record<string, unknown>) => Promise<Row | null>;
  update: (t: TestConvex, id: string, fields: Record<string, unknown>) => Promise<Row | null>;
  setStatus: (t: TestConvex, id: string, status: Status) => Promise<Row | null>;
  move: (t: TestConvex, id: string, direction: "up" | "down") => Promise<unknown>;
  remove: (t: TestConvex, id: string, confirmDelete?: boolean) => Promise<unknown>;
  seed: (t: TestConvex, options: SeedOptions) => Promise<string>;
  validCreate: Record<string, unknown>;
  invalidCreates: FieldCase[];
  invalidUpdates: FieldCase[];
  update1: { field: string; value: string };
};

export const ADMIN_ID = "user_admin";
export const OTHER_ID = "user_other";

export function useAdminAllowList() {
  beforeEach(() => {
    process.env.ADMIN_CLERK_USER_IDS = ADMIN_ID;
  });
  afterEach(() => {
    delete process.env.ADMIN_CLERK_USER_IDS;
  });
}

export function adminTest() {
  return convexTest(schema, modules).withIdentity({ subject: ADMIN_ID });
}

export async function auditRows(t: TestConvex) {
  return await t.run((ctx) => ctx.db.query("auditLogs").collect());
}

export async function tableRows(t: TestConvex, table: AdminHarness["table"]) {
  return await t.run(async (ctx) => await ctx.db.query(table).collect());
}

export function must<T>(value: T | null): T {
  if (value === null) {
    throw new Error("Expected a document");
  }
  return value;
}

export function describeAdminContract(h: AdminHarness) {
  describe(`${h.table} admin contract`, () => {
    useAdminAllowList();

    async function ids(t: TestConvex, status?: Status) {
      return (await h.list(t, status)).map((row) => row._id);
    }

    describe("authorization", () => {
      it.each([
        ["signed-out", undefined, "Unauthenticated"],
        ["non-admin", OTHER_ID, "Forbidden"],
      ] as const)(
        "denies a %s caller for all six admin functions",
        async (_who, subject, error) => {
          const base = convexTest(schema, modules);
          const id = await h.seed(base, { sortOrder: 0, status: "draft" });
          const caller = subject === undefined ? base : base.withIdentity({ subject });
          const before = await tableRows(base, h.table);

          await expect(h.list(caller)).rejects.toThrow(error);
          await expect(h.create(caller, h.validCreate)).rejects.toThrow(error);
          await expect(
            h.update(caller, id, { [h.update1.field]: h.update1.value }),
          ).rejects.toThrow(error);
          await expect(h.setStatus(caller, id, "published")).rejects.toThrow(error);
          await expect(h.move(caller, id, "down")).rejects.toThrow(error);
          await expect(h.remove(caller, id, true)).rejects.toThrow(error);

          expect(await tableRows(base, h.table)).toEqual(before);
          expect(await auditRows(base)).toHaveLength(0);
        },
      );
    });

    describe("create", () => {
      it("starts as a draft and is appended after the current last position", async () => {
        const t = adminTest();
        const first = must(await h.create(t, h.validCreate));
        expect(first).toMatchObject({ status: "draft", sortOrder: 0 });
        expect(first.publishedAt).toBeUndefined();

        await h.seed(t, { sortOrder: 5, status: "published", publishedAt: 1 });
        const next = must(await h.create(t, h.validCreate));
        expect(next.sortOrder).toBe(6);
        expect(next.status).toBe("draft");
      });

      it.each(h.invalidCreates)("rejects %s and stores nothing", async (_name, override, field) => {
        const t = adminTest();
        await expect(h.create(t, { ...h.validCreate, ...override })).rejects.toThrow(field);
        expect(await tableRows(t, h.table)).toHaveLength(0);
        expect(await auditRows(t)).toHaveLength(0);
      });
    });

    describe("update", () => {
      it("changes only the supplied field and stamps updatedAt", async () => {
        const t = adminTest();
        const created = must(await h.create(t, h.validCreate));
        const updated = must(
          await h.update(t, created._id, { [h.update1.field]: h.update1.value }),
        );

        expect(updated[h.update1.field]).toBe(h.update1.value);
        expect(updated.status).toBe("draft");
        expect(updated.updatedAt).toBeGreaterThanOrEqual(created.updatedAt);
        expect(updated.sortOrder).toBe(created.sortOrder);
      });

      it.each(h.invalidUpdates)(
        "rejects %s and leaves the record untouched",
        async (_name, override, field) => {
          const t = adminTest();
          const created = must(await h.create(t, h.validCreate));
          const auditsBefore = (await auditRows(t)).length;

          await expect(h.update(t, created._id, override)).rejects.toThrow(field);
          expect(await h.list(t)).toEqual([created]);
          expect(await auditRows(t)).toHaveLength(auditsBefore);
        },
      );
    });

    describe("list", () => {
      it("returns every status in admin order and filters through the status index", async () => {
        const t = adminTest();
        const late = await h.seed(t, { sortOrder: 4, status: "archived", publishedAt: 1 });
        const tieA = await h.seed(t, { sortOrder: 1, status: "published", publishedAt: 1 });
        const tieB = await h.seed(t, { sortOrder: 1, status: "draft" });
        const first = await h.seed(t, { sortOrder: 0, status: "review" });
        const tieC = await h.seed(t, { sortOrder: 1, status: "published", publishedAt: 1 });

        expect(await ids(t)).toEqual([first, tieA, tieB, tieC, late]);
        expect(await ids(t, "published")).toEqual([tieA, tieC]);
        expect(await ids(t, "draft")).toEqual([tieB]);
        expect(await ids(t, "review")).toEqual([first]);
        expect(await ids(t, "archived")).toEqual([late]);
      });
    });

    describe("setStatus", () => {
      it("stamps publishedAt once and never clears it", async () => {
        const t = adminTest();
        const created = must(await h.create(t, h.validCreate));

        const review = must(await h.setStatus(t, created._id, "review"));
        expect(review.publishedAt).toBeUndefined();

        const published = must(await h.setStatus(t, created._id, "published"));
        expect(typeof published.publishedAt).toBe("number");
        const stamp = published.publishedAt;

        const archived = must(await h.setStatus(t, created._id, "archived"));
        expect(archived.publishedAt).toBe(stamp);
        const draft = must(await h.setStatus(t, created._id, "draft"));
        expect(draft.publishedAt).toBe(stamp);
        const republished = must(await h.setStatus(t, created._id, "published"));
        expect(republished.publishedAt).toBe(stamp);
      });

      it("changes public visibility with the status", async () => {
        const t = adminTest();
        const created = must(await h.create(t, h.validCreate));
        expect(await h.published(t)).toEqual([]);

        await h.setStatus(t, created._id, "published");
        expect((await h.published(t)).map((row) => row._id)).toEqual([created._id]);

        await h.setStatus(t, created._id, "review");
        expect(await h.published(t)).toEqual([]);
      });
    });

    describe("move", () => {
      it("swaps with the neighbor and the public order follows", async () => {
        const t = adminTest();
        const a = await h.seed(t, { sortOrder: 0, status: "published", publishedAt: 1 });
        const b = await h.seed(t, { sortOrder: 5, status: "published", publishedAt: 1 });
        const c = await h.seed(t, { sortOrder: 9, status: "published", publishedAt: 1 });

        await h.move(t, b, "up");
        expect(await ids(t)).toEqual([b, a, c]);
        expect((await h.published(t)).map((row) => row._id)).toEqual([b, a, c]);

        await h.move(t, b, "down");
        expect(await ids(t)).toEqual([a, b, c]);
      });

      it("really moves rows that share a position, using creation order as the tie break", async () => {
        const t = adminTest();
        const a = await h.seed(t, { sortOrder: 3, status: "published", publishedAt: 1 });
        const b = await h.seed(t, { sortOrder: 3, status: "published", publishedAt: 1 });
        const c = await h.seed(t, { sortOrder: 3, status: "published", publishedAt: 1 });
        expect(await ids(t)).toEqual([a, b, c]);

        await h.move(t, c, "up");
        expect(await ids(t)).toEqual([a, c, b]);
        await h.move(t, c, "up");
        expect(await ids(t)).toEqual([c, a, b]);
        await h.move(t, a, "down");
        expect(await ids(t)).toEqual([c, b, a]);

        const orders = (await h.list(t)).map((row) => row.sortOrder);
        expect(new Set(orders).size).toBe(3);
        expect((await h.published(t)).map((row) => row._id)).toEqual([c, b, a]);
      });

      it("keeps rows that merely tie with the moved pair in their saved order", async () => {
        const t = adminTest();
        const a = await h.seed(t, { sortOrder: 1, status: "draft" });
        const b = await h.seed(t, { sortOrder: 1, status: "draft" });
        const c = await h.seed(t, { sortOrder: 2, status: "draft" });

        await h.move(t, c, "up");
        expect(await ids(t)).toEqual([a, c, b]);
      });

      it("rejects a move without a neighbor before writing anything", async () => {
        const t = adminTest();
        const a = await h.seed(t, { sortOrder: 0, status: "draft" });
        const b = await h.seed(t, { sortOrder: 1, status: "draft" });
        const before = await tableRows(t, h.table);

        await expect(h.move(t, a, "up")).rejects.toThrow("already first");
        await expect(h.move(t, b, "down")).rejects.toThrow("already last");
        expect(await tableRows(t, h.table)).toEqual(before);
        expect(await auditRows(t)).toHaveLength(0);
      });
    });

    describe("remove", () => {
      it("rejects an unconfirmed never-published draft without changing it", async () => {
        const t = adminTest();
        const id = await h.seed(t, { sortOrder: 0, status: "draft" });
        const before = await tableRows(t, h.table);

        await expect(h.remove(t, id)).rejects.toThrow("confirmDelete");
        await expect(h.remove(t, id, false)).rejects.toThrow("confirmDelete");
        expect(await tableRows(t, h.table)).toEqual(before);
        expect(await auditRows(t)).toHaveLength(0);
      });

      it("permanently deletes a confirmed never-published draft", async () => {
        const t = adminTest();
        const id = await h.seed(t, { sortOrder: 0, status: "draft" });

        await expect(h.remove(t, id, true)).resolves.toEqual({ deleted: true });
        expect(await tableRows(t, h.table)).toHaveLength(0);
      });

      it.each([
        ["a never-published review entry", "review", undefined],
        ["a formerly published entry returned to draft", "draft", 100],
        ["a published entry", "published", 100],
      ] as const)(
        "archives %s even when deletion is confirmed",
        async (_name, status, publishedAt) => {
          const t = adminTest();
          const id = await h.seed(t, { sortOrder: 0, status, publishedAt });

          await expect(h.remove(t, id, true)).resolves.toEqual({ archived: true });
          const [row] = await h.list(t);
          expect(row).toMatchObject({ _id: id, status: "archived" });
          expect(row.publishedAt).toBe(publishedAt);
        },
      );

      it("rejects an already archived entry without changing it", async () => {
        const t = adminTest();
        const id = await h.seed(t, { sortOrder: 0, status: "archived", publishedAt: 1 });
        const before = await tableRows(t, h.table);

        await expect(h.remove(t, id, true)).rejects.toThrow("already archived");
        expect(await tableRows(t, h.table)).toEqual(before);
        expect(await auditRows(t)).toHaveLength(0);
      });

      it("keeps an archived entry restorable through setStatus", async () => {
        const t = adminTest();
        const id = await h.seed(t, { sortOrder: 0, status: "published", publishedAt: 100 });
        await h.remove(t, id);
        const restored = must(await h.setStatus(t, id, "draft"));
        expect(restored).toMatchObject({ status: "draft", publishedAt: 100 });
      });
    });

    describe("audit", () => {
      it("writes exactly one record per successful mutation with the verified actor", async () => {
        const t = adminTest();
        const created = must(await h.create(t, h.validCreate));
        const other = await h.seed(t, { sortOrder: 10, status: "draft" });

        await h.update(t, created._id, { [h.update1.field]: h.update1.value });
        await h.setStatus(t, created._id, "published");
        await h.move(t, created._id, "down");
        await h.remove(t, created._id);
        await h.remove(t, other, true);

        const rows = await auditRows(t);
        expect(rows.map((row) => row.action)).toEqual([
          `${h.table}.create`,
          `${h.table}.update`,
          `${h.table}.setStatus`,
          `${h.table}.move`,
          `${h.table}.archive`,
          `${h.table}.delete`,
        ]);
        for (const row of rows.slice(0, 5)) {
          expect(row).toMatchObject({
            actorId: ADMIN_ID,
            entityTable: h.table,
            entityId: created._id,
          });
        }
        expect(rows[5]).toMatchObject({
          actorId: ADMIN_ID,
          entityTable: h.table,
          entityId: other,
          changedFields: ["_deleted"],
        });
        expect(rows[1].changedFields).toEqual([h.update1.field]);
        expect(rows[2].changedFields).toEqual(["status", "publishedAt"]);
        expect(rows[3].changedFields).toEqual(["sortOrder"]);
        expect(rows[4].changedFields).toEqual(["status"]);
      });

      it("never records field values", async () => {
        const t = adminTest();
        const created = must(await h.create(t, h.validCreate));
        await h.update(t, created._id, { [h.update1.field]: h.update1.value });

        const serialized = JSON.stringify(await auditRows(t));
        for (const value of [...Object.values(h.validCreate), h.update1.value]) {
          if (typeof value === "string") {
            expect(serialized).not.toContain(value);
          }
        }
      });
    });
  });
}
