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
  type Status,
  type TestConvex,
} from "./helpers/admin-contract";
import {
  expectNoValuesInAudit,
  expectOneAudit,
  expectRejectedWithoutAudit,
} from "./helpers/audit-assertions";

type SeedProject = {
  title: string;
  status: Status;
  slug?: string;
  sortOrder?: number;
  featured?: boolean;
  stage?: "planned" | "in-progress" | "released" | "archived";
  categoryId: Id<"projectCategories">;
  technologyIds?: Id<"projectTechnologies">[];
  extra?: {
    description?: string;
    objectives?: string;
    features?: string[];
    architecture?: string;
    repoUrl?: string;
    liveUrl?: string;
    documentationUrl?: string;
    releaseInfo?: string;
    updatedAt?: number;
  };
};

async function seedCategory(t: TestConvex, name: string, sortOrder: number) {
  return await t.run(async (ctx) => {
    return await ctx.db.insert("projectCategories", {
      name,
      nameKey: name.toLowerCase(),
      slug: name.toLowerCase().replace(/\s+/g, "-"),
      sortOrder,
    });
  });
}

async function seedTechnology(t: TestConvex, name: string) {
  return await t.run(async (ctx) => {
    return await ctx.db.insert("projectTechnologies", {
      name,
      nameKey: name.toLowerCase(),
      slug: name.toLowerCase(),
    });
  });
}

async function seedProject(t: TestConvex, project: SeedProject) {
  return await t.run(async (ctx) => {
    return await ctx.db.insert("projects", {
      slug: project.slug ?? project.title.toLowerCase().replace(/\s+/g, "-"),
      title: project.title,
      summary: `${project.title} summary`,
      description: `${project.title} description is private to the detail page`,
      features: ["Secret feature"],
      stage: project.stage ?? "released",
      categoryId: project.categoryId,
      technologyIds: project.technologyIds ?? [],
      featured: project.featured ?? false,
      sortOrder: project.sortOrder ?? 0,
      status: project.status,
      updatedAt: 1,
      ...project.extra,
    });
  });
}

const titles = (rows: Array<{ title: string }>) => rows.map((row) => row.title);

describe("projects.listPublished", () => {
  it("returns empty lists, options, and filters when nothing is published", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { title: "Hidden draft", status: "draft", categoryId: category });

    await expect(t.query(api.projects.listPublished, {})).resolves.toEqual({
      projects: [],
      options: { categories: [], technologies: [] },
      activeFilters: { categorySlug: null, technologySlugs: [] },
    });
  });

  it("works without any identity and lists only published projects", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    for (const status of ["draft", "review", "archived"] as const) {
      await seedProject(t, { title: `Hidden ${status}`, status, categoryId: category });
    }
    await seedProject(t, { title: "Visible", status: "published", categoryId: category });

    const { projects } = await t.query(api.projects.listPublished, {});
    expect(titles(projects)).toEqual(["Visible"]);
  });

  it("orders featured first, then by saved position, then creation time", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    const published = { status: "published", categoryId: category } as const;
    await seedProject(t, { ...published, title: "Plain late", sortOrder: 5 });
    await seedProject(t, { ...published, title: "Tie A", sortOrder: 2 });
    await seedProject(t, { ...published, title: "Tie B", sortOrder: 2 });
    await seedProject(t, { ...published, title: "Featured late", sortOrder: 9, featured: true });
    await seedProject(t, { ...published, title: "Featured first", sortOrder: 1, featured: true });
    await seedProject(t, { ...published, title: "Plain first", sortOrder: 0 });

    const first = await t.query(api.projects.listPublished, {});
    expect(titles(first.projects)).toEqual([
      "Featured first",
      "Featured late",
      "Plain first",
      "Tie A",
      "Tie B",
      "Plain late",
    ]);

    // A second load keeps the same order, including between projects that share a position.
    const second = await t.query(api.projects.listPublished, {});
    expect(titles(second.projects)).toEqual(titles(first.projects));
  });

  it("returns only the card fields, with resolved taxonomy names", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web application", 0);
    const react = await seedTechnology(t, "React");
    const convex = await seedTechnology(t, "Convex");
    const id = await seedProject(t, {
      title: "Card Project",
      status: "published",
      featured: true,
      stage: "in-progress",
      categoryId: category,
      technologyIds: [react, convex],
    });

    const { projects } = await t.query(api.projects.listPublished, {});
    expect(projects).toEqual([
      {
        _id: id,
        slug: "card-project",
        title: "Card Project",
        summary: "Card Project summary",
        stage: "in-progress",
        featured: true,
        category: { slug: "web-application", name: "Web application" },
        technologies: [
          { slug: "convex", name: "Convex" },
          { slug: "react", name: "React" },
        ],
      },
    ]);

    const serialized = JSON.stringify(projects);
    expect(serialized).not.toContain("Secret feature");
    expect(serialized).not.toContain("private to the detail page");
    expect(serialized).not.toContain('"status"');
  });

  it("offers only categories and technologies used by a published project", async () => {
    const t = convexTest(schema, modules);
    const web = await seedCategory(t, "Web", 1);
    const library = await seedCategory(t, "Library", 0);
    const secretCategory = await seedCategory(t, "Unreleased category", 2);
    const react = await seedTechnology(t, "React");
    const astro = await seedTechnology(t, "Astro");
    const secretTech = await seedTechnology(t, "Secret technology");
    await seedTechnology(t, "Unused");

    await seedProject(t, {
      title: "Public one",
      status: "published",
      categoryId: web,
      technologyIds: [react],
    });
    await seedProject(t, {
      title: "Public two",
      status: "published",
      categoryId: library,
      technologyIds: [astro, react],
    });
    for (const status of ["draft", "review", "archived"] as const) {
      await seedProject(t, {
        title: `Hidden ${status}`,
        status,
        categoryId: secretCategory,
        technologyIds: [secretTech],
      });
    }

    const { options } = await t.query(api.projects.listPublished, {});
    // Categories follow their saved order; technologies are alphabetical and not repeated.
    expect(options.categories.map((option) => option.name)).toEqual(["Library", "Web"]);
    expect(options.technologies.map((option) => option.name)).toEqual(["Astro", "React"]);

    const serialized = JSON.stringify(await t.query(api.projects.listPublished, {}));
    expect(serialized).not.toContain("Unreleased category");
    expect(serialized).not.toContain("Secret technology");
  });

  it("reports no active filters", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { title: "Visible", status: "published", categoryId: category });

    const { activeFilters } = await t.query(api.projects.listPublished, {});
    expect(activeFilters).toEqual({ categorySlug: null, technologySlugs: [] });
  });
});

describe("projects.listPublished filters", () => {
  // Memberships are written by the admin mutations in production; seeded rows mirror them here.
  async function seedWithMemberships(t: TestConvex, project: SeedProject) {
    const id = await seedProject(t, project);
    await t.run(async (ctx) => {
      for (const technologyId of project.technologyIds ?? []) {
        await ctx.db.insert("projectTechnologyMemberships", {
          projectId: id,
          technologyId,
          categoryId: project.categoryId,
          status: project.status,
        });
      }
    });
    return id;
  }

  async function seedCatalog() {
    const t = convexTest(schema, modules);
    const web = await seedCategory(t, "Web", 0);
    const library = await seedCategory(t, "Library", 1);
    const react = await seedTechnology(t, "React");
    const astro = await seedTechnology(t, "Astro");
    const rust = await seedTechnology(t, "Rust");
    const secret = await seedTechnology(t, "Secret");
    const published = { status: "published" } as const;
    await seedWithMemberships(t, {
      ...published,
      title: "Web React",
      sortOrder: 0,
      categoryId: web,
      technologyIds: [react],
    });
    await seedWithMemberships(t, {
      ...published,
      title: "Web both",
      sortOrder: 1,
      categoryId: web,
      technologyIds: [react, astro],
    });
    await seedWithMemberships(t, {
      ...published,
      title: "Library Astro",
      sortOrder: 2,
      categoryId: library,
      technologyIds: [astro],
    });
    await seedWithMemberships(t, {
      ...published,
      title: "Library plain",
      sortOrder: 3,
      categoryId: library,
    });
    await seedWithMemberships(t, {
      status: "draft",
      title: "Hidden draft",
      categoryId: web,
      technologyIds: [secret],
    });
    await seedWithMemberships(t, {
      status: "archived",
      title: "Hidden archived",
      categoryId: web,
      technologyIds: [rust, react],
    });
    return t;
  }

  const filtered = (t: TestConvex, args: { categorySlug?: string; technologySlugs?: string[] }) =>
    t.query(api.projects.listPublished, args);

  it("filters by category alone and reports it as active", async () => {
    const t = await seedCatalog();
    const result = await filtered(t, { categorySlug: "library" });
    expect(titles(result.projects)).toEqual(["Library Astro", "Library plain"]);
    expect(result.activeFilters).toEqual({ categorySlug: "library", technologySlugs: [] });
  });

  it("filters by one technology and ignores unpublished memberships", async () => {
    const t = await seedCatalog();
    const result = await filtered(t, { technologySlugs: ["react"] });
    expect(titles(result.projects)).toEqual(["Web React", "Web both"]);
  });

  it("matches any selected technology without repeating a project", async () => {
    const t = await seedCatalog();
    const result = await filtered(t, { technologySlugs: ["astro", "react", "astro"] });
    expect(titles(result.projects)).toEqual(["Web React", "Web both", "Library Astro"]);
    expect(result.activeFilters.technologySlugs).toEqual(["astro", "react"]);
  });

  it("requires the category and any selected technology together", async () => {
    const t = await seedCatalog();
    const result = await filtered(t, {
      categorySlug: "library",
      technologySlugs: ["astro", "react"],
    });
    expect(titles(result.projects)).toEqual(["Library Astro"]);
    expect(result.activeFilters).toEqual({
      categorySlug: "library",
      technologySlugs: ["astro", "react"],
    });
  });

  it("keeps featured-first order within a filtered list", async () => {
    const t = await seedCatalog();
    const web = await seedCategory(t, "Tools", 5);
    const react = await t.run(async (ctx) => {
      const row = await ctx.db
        .query("projectTechnologies")
        .withIndex("by_slug", (q) => q.eq("slug", "react"))
        .first();
      return must(row)._id;
    });
    await seedWithMemberships(t, {
      status: "published",
      title: "Featured react",
      sortOrder: 99,
      featured: true,
      categoryId: web,
      technologyIds: [react],
    });
    const result = await filtered(t, { technologySlugs: ["react"] });
    expect(titles(result.projects)).toEqual(["Featured react", "Web React", "Web both"]);
  });

  it("drops only invalid values and keeps the valid ones", async () => {
    const t = await seedCatalog();
    const result = await filtered(t, {
      categorySlug: "web",
      technologySlugs: ["react", "unknown", "secret", "rust"],
    });
    expect(titles(result.projects)).toEqual(["Web React", "Web both"]);
    expect(result.activeFilters).toEqual({ categorySlug: "web", technologySlugs: ["react"] });

    // An unknown category is dropped while a valid technology still applies.
    const mixed = await filtered(t, { categorySlug: "nope", technologySlugs: ["astro"] });
    expect(titles(mixed.projects)).toEqual(["Web both", "Library Astro"]);
    expect(mixed.activeFilters).toEqual({ categorySlug: null, technologySlugs: ["astro"] });
  });

  it("falls back to the full list when every value is invalid", async () => {
    const t = await seedCatalog();
    const unfiltered = await filtered(t, {});
    const result = await filtered(t, {
      categorySlug: "unknown",
      technologySlugs: ["secret", "rust", "unknown"],
    });
    expect(titles(result.projects)).toEqual(titles(unfiltered.projects));
    expect(result.activeFilters).toEqual({ categorySlug: null, technologySlugs: [] });
  });

  it("keeps valid selections that match nothing active, with the full options", async () => {
    const t = await seedCatalog();
    const none = await filtered(t, { categorySlug: "library", technologySlugs: ["react"] });
    expect(none.projects).toEqual([]);
    expect(none.activeFilters).toEqual({ categorySlug: "library", technologySlugs: ["react"] });
    expect(none.options.categories.map((option) => option.name)).toEqual(["Web", "Library"]);
    expect(none.options.technologies.map((option) => option.name)).toEqual(["Astro", "React"]);
  });

  it("offers ordered published-only options whatever the filters", async () => {
    const t = await seedCatalog();
    const { options } = await filtered(t, { categorySlug: "library", technologySlugs: ["astro"] });
    expect(options.categories.map((option) => option.slug)).toEqual(["web", "library"]);
    expect(options.technologies.map((option) => option.slug)).toEqual(["astro", "react"]);
    expect(JSON.stringify(options)).not.toContain("Secret");
    expect(JSON.stringify(options)).not.toContain("Rust");
  });
});

describe("projects.getPublishedBySlug", () => {
  const fullProject: Omit<SeedProject, "categoryId"> = {
    title: "Full Project",
    slug: "full-project",
    status: "published",
    stage: "released",
    featured: true,
    sortOrder: 4,
    extra: {
      description: "# About\n\nLong description.",
      objectives: "Learn things.",
      features: ["Second feature goes later", "First feature goes first"],
      architecture: "Architecture notes.",
      repoUrl: "https://github.com/example/full",
      liveUrl: "https://full.example.com",
      documentationUrl: "https://docs.example.com/full",
      releaseInfo: "v1.0.0, 2026-01-15",
    },
  };

  it("returns the full public shape with resolved taxonomy names", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web application", 0);
    const react = await seedTechnology(t, "React");
    const convex = await seedTechnology(t, "Convex");
    const id = await seedProject(t, {
      ...fullProject,
      categoryId: category,
      technologyIds: [react, convex],
    });

    await expect(
      t.query(api.projects.getPublishedBySlug, { slug: "full-project" }),
    ).resolves.toEqual({
      _id: id,
      slug: "full-project",
      title: "Full Project",
      summary: "Full Project summary",
      description: "# About\n\nLong description.",
      objectives: "Learn things.",
      // Features keep the admin's order; only taxonomy is sorted.
      features: ["Second feature goes later", "First feature goes first"],
      architecture: "Architecture notes.",
      repoUrl: "https://github.com/example/full",
      liveUrl: "https://full.example.com",
      documentationUrl: "https://docs.example.com/full",
      stage: "released",
      releaseInfo: "v1.0.0, 2026-01-15",
      category: { slug: "web-application", name: "Web application" },
      technologies: [
        { slug: "convex", name: "Convex" },
        { slug: "react", name: "React" },
      ],
    });
  });

  it("omits optional fields that are not set instead of returning empty values", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, {
      title: "Minimal",
      status: "published",
      categoryId: category,
      extra: { features: [] },
    });

    const project = await t.query(api.projects.getPublishedBySlug, { slug: "minimal" });
    expect(project).not.toBeNull();
    const keys = Object.keys(project ?? {});
    for (const optional of [
      "objectives",
      "architecture",
      "repoUrl",
      "liveUrl",
      "documentationUrl",
      "releaseInfo",
    ]) {
      expect(keys).not.toContain(optional);
    }
    expect(project).toMatchObject({ features: [], technologies: [] });
  });

  it("never exposes publishing, ordering, or internal fields", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { ...fullProject, categoryId: category });

    const project = await t.query(api.projects.getPublishedBySlug, { slug: "full-project" });
    const keys = Object.keys(project ?? {});
    for (const hidden of [
      "status",
      "featured",
      "sortOrder",
      "publishedAt",
      "updatedAt",
      "categoryId",
      "technologyIds",
      "_creationTime",
    ]) {
      expect(keys).not.toContain(hidden);
    }
  });

  it("gives the identical null for draft, review, archived, deleted, and unknown addresses", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { title: "Public", status: "published", categoryId: category });
    for (const status of ["draft", "review", "archived"] as const) {
      await seedProject(t, { title: `Hidden ${status}`, status, categoryId: category });
    }
    const deleted = await seedProject(t, {
      title: "Deleted",
      status: "published",
      categoryId: category,
    });
    await t.run(async (ctx) => await ctx.db.delete(deleted));

    const slugs = [
      "hidden-draft",
      "hidden-review",
      "hidden-archived",
      "deleted",
      "never-existed",
      "",
      "PUBLIC",
    ];
    for (const slug of slugs) {
      await expect(t.query(api.projects.getPublishedBySlug, { slug })).resolves.toBeNull();
    }
    await expect(
      t.query(api.projects.getPublishedBySlug, { slug: "public" }),
    ).resolves.not.toBeNull();
  });

  it("follows the project status in both directions", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    const id = await seedProject(t, { title: "Toggle", status: "draft", categoryId: category });
    const read = async () => await t.query(api.projects.getPublishedBySlug, { slug: "toggle" });

    expect(await read()).toBeNull();
    await t.run(async (ctx) => await ctx.db.patch(id, { status: "published" }));
    expect(await read()).not.toBeNull();
    await t.run(async (ctx) => await ctx.db.patch(id, { status: "archived" }));
    expect(await read()).toBeNull();
  });

  it("finds the right project when another project shares a prefix or status", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { title: "App", status: "published", categoryId: category });
    await seedProject(t, { title: "App Two", status: "published", categoryId: category });

    const project = await t.query(api.projects.getPublishedBySlug, { slug: "app-two" });
    expect(project).toMatchObject({ title: "App Two" });
  });
});

describe("projects.listPublishedSlugs", () => {
  it("returns nothing when no project is published", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, { title: "Draft", status: "draft", categoryId: category });
    await expect(t.query(api.projects.listPublishedSlugs, {})).resolves.toEqual([]);
  });

  it("lists only published slugs with their update time and nothing else", async () => {
    const t = convexTest(schema, modules);
    const category = await seedCategory(t, "Web", 0);
    await seedProject(t, {
      title: "Second",
      status: "published",
      sortOrder: 2,
      categoryId: category,
      extra: { updatedAt: 200 },
    });
    await seedProject(t, {
      title: "First",
      status: "published",
      sortOrder: 1,
      categoryId: category,
      extra: { updatedAt: 100 },
    });
    for (const status of ["draft", "review", "archived"] as const) {
      await seedProject(t, { title: `Hidden ${status}`, status, categoryId: category });
    }

    const entries = await t.query(api.projects.listPublishedSlugs, {});
    expect(entries).toEqual([
      { slug: "first", updatedAt: 100 },
      { slug: "second", updatedAt: 200 },
    ]);
    expect(JSON.stringify(entries)).not.toContain("hidden");
  });

  it("works without an identity", async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.projects.listPublishedSlugs, {})).resolves.toEqual([]);
  });
});

describe("projects admin CRUD and lifecycle", () => {
  useAdminAllowList();

  async function setup() {
    const t = adminTest();
    const web = await seedCategory(t, "Web", 0);
    const library = await seedCategory(t, "Library", 1);
    const react = await seedTechnology(t, "React");
    const convex = await seedTechnology(t, "Convex");
    const astro = await seedTechnology(t, "Astro");
    const valid = {
      title: "Portfolio Site",
      summary: "A personal site",
      description: "# About\n\nPrivate-description-text",
      stage: "in-progress" as const,
      categoryId: web,
    };
    return { t, web, library, react, convex, astro, valid };
  }

  const memberships = async (t: TestConvex, projectId?: Id<"projects">) => {
    const rows = await t.run(
      async (ctx) => await ctx.db.query("projectTechnologyMemberships").collect(),
    );
    return rows.filter((row) => projectId === undefined || row.projectId === projectId);
  };
  const projectRows = async (t: TestConvex) =>
    await t.run(async (ctx) => await ctx.db.query("projects").collect());
  const actions = async (t: TestConvex) => (await auditRows(t)).map((row) => row.action);

  describe("authorization", () => {
    it.each([
      ["signed-out", undefined, "Unauthenticated"],
      ["non-admin", OTHER_ID, "Forbidden"],
    ] as const)("denies a %s caller for every admin function", async (_who, subject, error) => {
      const { t: admin, web, valid } = await setup();
      const id = await seedProject(admin, { title: "Seeded", status: "draft", categoryId: web });
      const base = convexTest(schema, modules);
      const caller = subject === undefined ? base : base.withIdentity({ subject });
      const before = await projectRows(admin);

      await expect(caller.query(api.projects.adminList, {})).rejects.toThrow(error);
      await expect(caller.query(api.projects.adminGet, { id })).rejects.toThrow(error);
      await expect(caller.mutation(api.projects.adminCreate, valid)).rejects.toThrow(error);
      await expect(
        caller.mutation(api.projects.adminUpdate, { id, title: "Changed" }),
      ).rejects.toThrow(error);
      await expect(
        caller.mutation(api.projects.adminSetStatus, { id, status: "published" }),
      ).rejects.toThrow(error);
      await expect(
        caller.mutation(api.projects.adminRemove, { id, confirmDelete: true }),
      ).rejects.toThrow(error);

      expect(await projectRows(admin)).toEqual(before);
      expect(await auditRows(admin)).toHaveLength(0);
    });
  });

  describe("adminCreate", () => {
    it("creates a non-featured draft with a proposed slug, appended after the last position", async () => {
      const { t, web, react, valid } = await setup();
      await seedProject(t, {
        title: "Existing",
        status: "published",
        sortOrder: 7,
        categoryId: web,
      });

      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react] }),
      );
      expect(created).toMatchObject({
        title: "Portfolio Site",
        slug: "portfolio-site",
        status: "draft",
        featured: false,
        sortOrder: 8,
        features: [],
        technologyIds: [react],
      });
      expect(created.publishedAt).toBeUndefined();
      await expect(
        t.query(api.projects.getPublishedBySlug, { slug: "portfolio-site" }),
      ).resolves.toBeNull();
    });

    it("trims fields, clears blank optional values, and keeps an explicit slug", async () => {
      const { t, valid } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, {
          ...valid,
          title: "  Padded  ",
          slug: " custom-slug ",
          objectives: "   ",
          repoUrl: " https://github.com/example/repo ",
          features: [" One ", "Two"],
        }),
      );
      expect(created).toMatchObject({
        title: "Padded",
        slug: "custom-slug",
        repoUrl: "https://github.com/example/repo",
        features: ["One", "Two"],
      });
      expect(created.objectives).toBeUndefined();
    });

    it("creates the technology memberships mirroring the draft status and category", async () => {
      const { t, web, react, convex, valid } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react, convex] }),
      );
      const rows = await memberships(t, created._id);
      expect(rows.map((row) => row.technologyId).sort()).toEqual([convex, react].sort());
      for (const row of rows) {
        expect(row).toMatchObject({ categoryId: web, status: "draft" });
      }
    });

    it("rejects a duplicate slug without storing anything", async () => {
      const { t, valid } = await setup();
      await t.mutation(api.projects.adminCreate, valid);

      await expect(t.mutation(api.projects.adminCreate, valid)).rejects.toThrow("slug");
      await expect(
        t.mutation(api.projects.adminCreate, { ...valid, title: "Other", slug: "portfolio-site" }),
      ).rejects.toThrow("already used");
      expect(await projectRows(t)).toHaveLength(1);
      expect(await actions(t)).toEqual(["projects.create"]);
    });

    it("never invents a collision suffix for a proposed slug", async () => {
      const { t, valid } = await setup();
      await seedProject(t, {
        title: "Taken",
        slug: "portfolio-site",
        status: "archived",
        categoryId: valid.categoryId,
      });
      await expect(t.mutation(api.projects.adminCreate, valid)).rejects.toThrow("slug");
    });

    it.each([
      ["a blank title", { title: "  " }, "title"],
      ["an over-length title", { title: "x".repeat(161) }, "title"],
      ["a title that cannot become a slug", { title: "日本語" }, "slug"],
      ["an invalid slug", { slug: "Not Valid" }, "slug"],
      ["a blank summary", { summary: "" }, "summary"],
      ["an over-length summary", { summary: "x".repeat(301) }, "summary"],
      ["a blank description", { description: " " }, "description"],
      ["an over-length description", { description: "x".repeat(20_001) }, "description"],
      ["over-length objectives", { objectives: "x".repeat(5_001) }, "objectives"],
      ["over-length architecture", { architecture: "x".repeat(10_001) }, "architecture"],
      ["over-length release info", { releaseInfo: "x".repeat(301) }, "releaseInfo"],
      ["more than 20 features", { features: Array.from({ length: 21 }, () => "f") }, "features"],
      ["a blank feature", { features: ["ok", " "] }, "features[1]"],
      ["an over-length feature", { features: ["x".repeat(201)] }, "features[0]"],
      ["a non-https repository link", { repoUrl: "http://example.com" }, "repoUrl"],
      ["an unparseable live link", { liveUrl: "not a url" }, "liveUrl"],
      [
        "a script documentation link",
        { documentationUrl: "javascript:alert(1)" },
        "documentationUrl",
      ],
    ])("rejects %s and stores nothing", async (_name, override, field) => {
      const { t, react, valid } = await setup();
      await expect(
        t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react], ...override }),
      ).rejects.toThrow(field);
      expect(await projectRows(t)).toHaveLength(0);
      expect(await memberships(t)).toHaveLength(0);
      expect(await auditRows(t)).toHaveLength(0);
    });

    it("rejects a missing category, a missing technology, and a repeated technology", async () => {
      const { t, valid, react } = await setup();
      const gone = await t.run(async (ctx) => {
        const id = await ctx.db.insert("projectCategories", {
          name: "Gone",
          nameKey: "gone",
          slug: "gone",
          sortOrder: 9,
        });
        await ctx.db.delete(id);
        return id;
      });
      const goneTech = await t.run(async (ctx) => {
        const id = await ctx.db.insert("projectTechnologies", {
          name: "Gone",
          nameKey: "gone",
          slug: "gone",
        });
        await ctx.db.delete(id);
        return id;
      });

      await expect(
        t.mutation(api.projects.adminCreate, { ...valid, categoryId: gone }),
      ).rejects.toThrow("categoryId");
      await expect(
        t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [goneTech] }),
      ).rejects.toThrow("technologyIds");
      await expect(
        t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react, react] }),
      ).rejects.toThrow("technologyIds");
      expect(await projectRows(t)).toHaveLength(0);
      expect(await auditRows(t)).toHaveLength(0);
    });
  });

  describe("adminUpdate", () => {
    it("keeps the slug when only the title changes", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      const updated = must(
        await t.mutation(api.projects.adminUpdate, { id: created._id, title: "Renamed Entirely" }),
      );
      expect(updated).toMatchObject({ title: "Renamed Entirely", slug: "portfolio-site" });
    });

    it("changes the slug only when one is supplied, and rejects a taken or invalid one", async () => {
      const { t, valid, web } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      await seedProject(t, { title: "Other", slug: "other", status: "draft", categoryId: web });

      await expect(
        t.mutation(api.projects.adminUpdate, { id: created._id, slug: "other" }),
      ).rejects.toThrow("already used");
      await expect(
        t.mutation(api.projects.adminUpdate, { id: created._id, slug: "Bad Slug" }),
      ).rejects.toThrow("slug");
      // Resubmitting its own address is not a conflict.
      await t.mutation(api.projects.adminUpdate, { id: created._id, slug: "portfolio-site" });
      const moved = must(
        await t.mutation(api.projects.adminUpdate, { id: created._id, slug: "new-address" }),
      );
      expect(moved.slug).toBe("new-address");
    });

    it("changes only supplied fields, clears blank optional ones, and keeps status and order", async () => {
      const { t, valid } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, {
          ...valid,
          objectives: "Goals",
          repoUrl: "https://github.com/example/repo",
        }),
      );

      const updated = must(
        await t.mutation(api.projects.adminUpdate, {
          id: created._id,
          summary: "New summary",
          objectives: "  ",
          stage: "released",
        }),
      );
      expect(updated).toMatchObject({
        summary: "New summary",
        stage: "released",
        description: created.description,
        repoUrl: "https://github.com/example/repo",
        status: "draft",
        sortOrder: created.sortOrder,
      });
      expect(updated.objectives).toBeUndefined();
    });

    it.each([
      ["an emptied title", { title: "" }, "title"],
      ["an over-length summary", { summary: "x".repeat(301) }, "summary"],
      ["an insecure link", { repoUrl: "http://example.com" }, "repoUrl"],
      ["too many features", { features: Array.from({ length: 21 }, () => "f") }, "features"],
    ])("rejects %s and leaves the project untouched", async (_name, override, field) => {
      const { t, valid, react } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react] }),
      );
      const projectsBefore = await projectRows(t);
      const membershipsBefore = await memberships(t);
      const auditBefore = await auditRows(t);

      await expect(
        t.mutation(api.projects.adminUpdate, { id: created._id, ...override }),
      ).rejects.toThrow(field);
      expect(await projectRows(t)).toEqual(projectsBefore);
      expect(await memberships(t)).toEqual(membershipsBefore);
      expect(await auditRows(t)).toEqual(auditBefore);
    });

    it("applies nothing when one of several changes is invalid", async () => {
      const { t, valid, library, react } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      const before = await projectRows(t);

      await expect(
        t.mutation(api.projects.adminUpdate, {
          id: created._id,
          summary: "Valid change",
          categoryId: library,
          technologyIds: [react],
          liveUrl: "ftp://example.com",
        }),
      ).rejects.toThrow("liveUrl");
      expect(await projectRows(t)).toEqual(before);
      expect(await memberships(t)).toHaveLength(0);
    });

    it("rejects a missing category or technology without changes", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      const goneCategory = await t.run(async (ctx) => {
        const id = await ctx.db.insert("projectCategories", {
          name: "Gone",
          nameKey: "gone",
          slug: "gone",
          sortOrder: 9,
        });
        await ctx.db.delete(id);
        return id;
      });
      const before = await projectRows(t);

      await expect(
        t.mutation(api.projects.adminUpdate, { id: created._id, categoryId: goneCategory }),
      ).rejects.toThrow("categoryId");
      expect(await projectRows(t)).toEqual(before);
    });

    it("rejects an unknown project", async () => {
      const { t, web } = await setup();
      const id = await seedProject(t, { title: "Gone", status: "draft", categoryId: web });
      await t.run(async (ctx) => await ctx.db.delete(id));
      await expect(t.mutation(api.projects.adminUpdate, { id, title: "x" })).rejects.toThrow("id");
    });
  });

  describe("adminList and adminGet", () => {
    it("lists every status in admin order and filters through the status index", async () => {
      const { t, web } = await setup();
      const late = await seedProject(t, {
        title: "Late",
        status: "archived",
        sortOrder: 4,
        categoryId: web,
      });
      const tieA = await seedProject(t, {
        title: "Tie A",
        status: "published",
        sortOrder: 1,
        categoryId: web,
      });
      const tieB = await seedProject(t, {
        title: "Tie B",
        status: "draft",
        sortOrder: 1,
        categoryId: web,
      });
      const first = await seedProject(t, {
        title: "First",
        status: "review",
        sortOrder: 0,
        categoryId: web,
      });

      const ids = async (status?: Status) =>
        (await t.query(api.projects.adminList, status ? { status } : {})).map((row) => row._id);
      expect(await ids()).toEqual([first, tieA, tieB, late]);
      expect(await ids("published")).toEqual([tieA]);
      expect(await ids("draft")).toEqual([tieB]);
      expect(await ids("review")).toEqual([first]);
      expect(await ids("archived")).toEqual([late]);
    });

    it("returns the full document, or null when it does not exist", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      await expect(t.query(api.projects.adminGet, { id: created._id })).resolves.toEqual(created);

      await t.mutation(api.projects.adminRemove, { id: created._id, confirmDelete: true });
      await expect(t.query(api.projects.adminGet, { id: created._id })).resolves.toBeNull();
    });
  });

  describe("adminSetStatus", () => {
    it("moves visibility with the status and stamps publishedAt once", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      const read = async () =>
        await t.query(api.projects.getPublishedBySlug, { slug: "portfolio-site" });
      const setStatus = async (status: Status) =>
        must(await t.mutation(api.projects.adminSetStatus, { id: created._id, status }));

      expect((await setStatus("review")).publishedAt).toBeUndefined();
      expect(await read()).toBeNull();

      const published = await setStatus("published");
      expect(typeof published.publishedAt).toBe("number");
      expect(await read()).not.toBeNull();

      const stamp = published.publishedAt;
      expect((await setStatus("archived")).publishedAt).toBe(stamp);
      expect(await read()).toBeNull();
      expect((await setStatus("draft")).publishedAt).toBe(stamp);
      expect((await setStatus("published")).publishedAt).toBe(stamp);
      expect(await read()).not.toBeNull();
    });

    it("keeps membership status in step with every status change", async () => {
      const { t, valid, react } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react] }),
      );

      for (const status of ["published", "review", "archived", "draft"] as const) {
        await t.mutation(api.projects.adminSetStatus, { id: created._id, status });
        const rows = await memberships(t, created._id);
        expect(rows.map((row) => row.status)).toEqual([status]);
      }
    });
  });

  describe("adminRemove", () => {
    it("rejects an unconfirmed never-published draft without changing it", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      const before = await projectRows(t);

      await expect(t.mutation(api.projects.adminRemove, { id: created._id })).rejects.toThrow(
        "confirmDelete",
      );
      await expect(
        t.mutation(api.projects.adminRemove, { id: created._id, confirmDelete: false }),
      ).rejects.toThrow("confirmDelete");
      expect(await projectRows(t)).toEqual(before);
      expect(await actions(t)).toEqual(["projects.create"]);
    });

    it("permanently deletes a confirmed never-published draft with its memberships", async () => {
      const { t, valid, react, convex } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react, convex] }),
      );
      const other = must(
        await t.mutation(api.projects.adminCreate, {
          ...valid,
          title: "Keep",
          technologyIds: [react],
        }),
      );

      await expect(
        t.mutation(api.projects.adminRemove, { id: created._id, confirmDelete: true }),
      ).resolves.toEqual({ deleted: true });
      expect(await projectRows(t).then((rows) => rows.map((row) => row._id))).toEqual([other._id]);
      expect((await memberships(t)).map((row) => row.projectId)).toEqual([other._id]);
    });

    it.each([
      ["a never-published review project", "review", false],
      ["a formerly published project returned to draft", "draft", true],
      ["a published project", "published", true],
    ] as const)("archives %s even when deletion is confirmed", async (_name, status, published) => {
      const { t, valid, react } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react] }),
      );
      if (published) {
        await t.mutation(api.projects.adminSetStatus, { id: created._id, status: "published" });
      }
      const current = must(
        await t.mutation(api.projects.adminSetStatus, { id: created._id, status }),
      );

      await expect(
        t.mutation(api.projects.adminRemove, { id: created._id, confirmDelete: true }),
      ).resolves.toEqual({ archived: true });
      const archived = must(await t.query(api.projects.adminGet, { id: created._id }));
      expect(archived.status).toBe("archived");
      expect(archived.publishedAt).toBe(current.publishedAt);
      expect((await memberships(t, created._id)).map((row) => row.status)).toEqual(["archived"]);
      await expect(
        t.query(api.projects.getPublishedBySlug, { slug: "portfolio-site" }),
      ).resolves.toBeNull();
    });

    it("rejects an already archived project and keeps it restorable", async () => {
      const { t, valid } = await setup();
      const created = must(await t.mutation(api.projects.adminCreate, valid));
      await t.mutation(api.projects.adminSetStatus, { id: created._id, status: "published" });
      await t.mutation(api.projects.adminRemove, { id: created._id });
      const auditCount = (await auditRows(t)).length;

      await expect(
        t.mutation(api.projects.adminRemove, { id: created._id, confirmDelete: true }),
      ).rejects.toThrow("already archived");
      expect(await auditRows(t)).toHaveLength(auditCount);

      const restored = must(
        await t.mutation(api.projects.adminSetStatus, { id: created._id, status: "draft" }),
      );
      expect(restored.status).toBe("draft");
      expect(restored.publishedAt).toBeDefined();
    });
  });

  describe("membership synchronization", () => {
    it("adds, removes, and re-points memberships when technologies and category change", async () => {
      const { t, valid, web, library, react, convex, astro } = await setup();
      const created = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react, convex] }),
      );
      await t.mutation(api.projects.adminSetStatus, { id: created._id, status: "published" });

      await t.mutation(api.projects.adminUpdate, {
        id: created._id,
        technologyIds: [convex, astro],
      });
      let rows = await memberships(t, created._id);
      expect(rows.map((row) => row.technologyId).sort()).toEqual([astro, convex].sort());
      expect(rows.every((row) => row.status === "published" && row.categoryId === web)).toBe(true);

      await t.mutation(api.projects.adminUpdate, { id: created._id, categoryId: library });
      rows = await memberships(t, created._id);
      expect(rows).toHaveLength(2);
      expect(rows.every((row) => row.categoryId === library)).toBe(true);

      await t.mutation(api.projects.adminUpdate, { id: created._id, technologyIds: [] });
      expect(await memberships(t, created._id)).toHaveLength(0);
    });

    it("leaves other projects' memberships untouched", async () => {
      const { t, valid, react } = await setup();
      const a = must(
        await t.mutation(api.projects.adminCreate, { ...valid, technologyIds: [react] }),
      );
      const b = must(
        await t.mutation(api.projects.adminCreate, {
          ...valid,
          title: "B",
          technologyIds: [react],
        }),
      );
      await t.mutation(api.projects.adminSetStatus, { id: a._id, status: "published" });

      expect((await memberships(t, b._id)).map((row) => row.status)).toEqual(["draft"]);
      expect((await memberships(t, a._id)).map((row) => row.status)).toEqual(["published"]);
    });
  });

  describe("adminMove and adminSetFeatured", () => {
    const published = (title: string, sortOrder: number, extra: Partial<SeedProject> = {}) =>
      ({ title, sortOrder, status: "published", ...extra }) as const;

    it.each([
      ["signed-out", undefined, "Unauthenticated"],
      ["non-admin", OTHER_ID, "Forbidden"],
    ] as const)("denies a %s caller without changing anything", async (_who, subject, error) => {
      const { t: admin, web } = await setup();
      const a = await seedProject(admin, { ...published("A", 0), categoryId: web });
      const b = await seedProject(admin, { ...published("B", 1), categoryId: web });
      const base = convexTest(schema, modules);
      const caller = subject === undefined ? base : base.withIdentity({ subject });
      const before = await projectRows(admin);

      await expect(
        caller.mutation(api.projects.adminMove, { id: b, direction: "up" }),
      ).rejects.toThrow(error);
      await expect(
        caller.mutation(api.projects.adminSetFeatured, { id: a, featured: true }),
      ).rejects.toThrow(error);

      expect(await projectRows(admin)).toEqual(before);
      expect(await auditRows(admin)).toHaveLength(0);
    });

    it("moves a project past its neighbor and shows the new public order", async () => {
      const { t, web } = await setup();
      await seedProject(t, { ...published("A", 0), categoryId: web });
      await seedProject(t, { ...published("B", 1), categoryId: web });
      const c = await seedProject(t, { ...published("C", 2), categoryId: web });
      const listed = async () => titles((await t.query(api.projects.listPublished, {})).projects);

      await expect(listed()).resolves.toEqual(["A", "B", "C"]);
      await t.mutation(api.projects.adminMove, { id: c, direction: "up" });
      await expect(listed()).resolves.toEqual(["A", "C", "B"]);
      await t.mutation(api.projects.adminMove, { id: c, direction: "up" });
      await expect(listed()).resolves.toEqual(["C", "A", "B"]);
      await t.mutation(api.projects.adminMove, { id: c, direction: "down" });
      await expect(listed()).resolves.toEqual(["A", "C", "B"]);
    });

    it("rejects moving past either end and leaves order and audit untouched", async () => {
      const { t, web } = await setup();
      const a = await seedProject(t, { ...published("A", 0), categoryId: web });
      const b = await seedProject(t, { ...published("B", 1), categoryId: web });
      const before = await projectRows(t);

      await expect(t.mutation(api.projects.adminMove, { id: a, direction: "up" })).rejects.toThrow(
        "already first",
      );
      await expect(
        t.mutation(api.projects.adminMove, { id: b, direction: "down" }),
      ).rejects.toThrow("already last");
      expect(await projectRows(t)).toEqual(before);
      expect(await auditRows(t)).toHaveLength(0);
    });

    it("rejects an unknown project", async () => {
      const { t, web } = await setup();
      const id = await seedProject(t, { ...published("Gone", 0), categoryId: web });
      await t.run(async (ctx) => await ctx.db.delete(id));
      await expect(t.mutation(api.projects.adminMove, { id, direction: "up" })).rejects.toThrow(
        "was not found",
      );
      await expect(
        t.mutation(api.projects.adminSetFeatured, { id, featured: true }),
      ).rejects.toThrow("was not found");
    });

    it("keeps equal positions stable and moves between them predictably", async () => {
      const { t, web } = await setup();
      await seedProject(t, { ...published("Tie A", 0), categoryId: web });
      await seedProject(t, { ...published("Tie B", 0), categoryId: web });
      const c = await seedProject(t, { ...published("Tie C", 0), categoryId: web });
      const listed = async () => titles((await t.query(api.projects.listPublished, {})).projects);

      // Ties fall back to creation time, and repeated reads agree.
      await expect(listed()).resolves.toEqual(["Tie A", "Tie B", "Tie C"]);
      await expect(listed()).resolves.toEqual(["Tie A", "Tie B", "Tie C"]);

      await t.mutation(api.projects.adminMove, { id: c, direction: "up" });
      await expect(listed()).resolves.toEqual(["Tie A", "Tie C", "Tie B"]);
      const positions = (await projectRows(t)).map((row) => row.sortOrder).sort();
      expect(new Set(positions).size).toBe(3);
    });

    it("moves among all statuses, so unpublished projects keep their place", async () => {
      const { t, web } = await setup();
      const a = await seedProject(t, { ...published("A", 0), categoryId: web });
      await seedProject(t, { title: "Draft", status: "draft", sortOrder: 1, categoryId: web });
      await seedProject(t, { ...published("B", 2), categoryId: web });

      await t.mutation(api.projects.adminMove, { id: a, direction: "down" });
      const admin = await t.query(api.projects.adminList, {});
      expect(titles(admin)).toEqual(["Draft", "A", "B"]);
    });

    it("features and unfeatures a project, which moves it first publicly", async () => {
      const { t, web } = await setup();
      await seedProject(t, { ...published("A", 0), categoryId: web });
      const b = await seedProject(t, { ...published("B", 1), categoryId: web });
      const c = await seedProject(t, { ...published("C", 2), categoryId: web });
      const listed = async () => titles((await t.query(api.projects.listPublished, {})).projects);

      const featured = await t.mutation(api.projects.adminSetFeatured, { id: c, featured: true });
      expect(featured).toMatchObject({ featured: true });
      await expect(listed()).resolves.toEqual(["C", "A", "B"]);

      // Featured projects keep the saved order among themselves.
      await t.mutation(api.projects.adminSetFeatured, { id: b, featured: true });
      await expect(listed()).resolves.toEqual(["B", "C", "A"]);
      await t.mutation(api.projects.adminMove, { id: c, direction: "up" });
      await expect(listed()).resolves.toEqual(["C", "B", "A"]);

      await t.mutation(api.projects.adminSetFeatured, { id: c, featured: false });
      await expect(listed()).resolves.toEqual(["B", "A", "C"]);
    });

    it("writes one audit record per change and none when the value is unchanged", async () => {
      const { t, web } = await setup();
      const a = await seedProject(t, { ...published("A", 0), categoryId: web });
      const b = await seedProject(t, { ...published("B", 1), categoryId: web });

      await t.mutation(api.projects.adminSetFeatured, { id: a, featured: true });
      await t.mutation(api.projects.adminSetFeatured, { id: a, featured: true });
      await t.mutation(api.projects.adminMove, { id: b, direction: "up" });

      const rows = await auditRows(t);
      expect(rows.map((row) => row.action)).toEqual(["projects.setFeatured", "projects.move"]);
      expect(rows.map((row) => row.changedFields)).toEqual([["featured"], ["sortOrder"]]);
      expect(rows.map((row) => row.entityId)).toEqual([a, b]);
      for (const row of rows) {
        expect(row).toMatchObject({ actorId: "user_admin", entityTable: "projects" });
      }
    });
  });

  describe("audit", () => {
    it("audits every successful change once with actor, entity, and field names only", async () => {
      const { t, valid } = await setup();
      const audit = (action: string, changedFields: string[], id: string) => ({
        actorId: "user_admin",
        action,
        entityTable: "projects",
        entityId: id,
        changedFields,
      });

      const created = must(
        await expectOneAudit(t, () => t.mutation(api.projects.adminCreate, valid), {
          actorId: "user_admin",
          action: "projects.create",
          entityTable: "projects",
          entityId: (result) => must(result)._id,
          changedFields: [
            "title",
            "slug",
            "summary",
            "description",
            "features",
            "stage",
            "categoryId",
            "technologyIds",
            "featured",
            "sortOrder",
            "status",
          ],
        }),
      );
      const other = must(await t.mutation(api.projects.adminCreate, { ...valid, title: "Other" }));
      const id = created._id;

      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminUpdate, { id, summary: "Changed summary" }),
        audit("projects.update", ["summary"], id),
      );
      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminSetStatus, { id, status: "published" }),
        audit("projects.setStatus", ["status", "publishedAt"], id),
      );
      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminSetFeatured, { id, featured: true }),
        audit("projects.setFeatured", ["featured"], id),
      );
      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminMove, { id, direction: "down" }),
        audit("projects.move", ["sortOrder"], id),
      );
      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminRemove, { id }),
        audit("projects.archive", ["status"], id),
      );
      await expectOneAudit(
        t,
        () => t.mutation(api.projects.adminRemove, { id: other._id, confirmDelete: true }),
        audit("projects.delete", ["_deleted"], other._id),
      );

      await expectNoValuesInAudit(t, [
        "Changed summary",
        "A personal site",
        "Private-description-text",
      ]);
    });

    it("leaves no audit record and no change when a mutation is rejected or denied", async () => {
      const { t, valid } = await setup();
      const base = convexTest(schema, modules);
      const first = must(await t.mutation(api.projects.adminCreate, valid));
      const second = must(
        await t.mutation(api.projects.adminCreate, { ...valid, title: "Second", slug: "second" }),
      );

      await expectRejectedWithoutAudit(
        t,
        () => t.mutation(api.projects.adminCreate, { ...valid, slug: "second" }),
        "slug",
      );
      await expectRejectedWithoutAudit(
        t,
        () => t.mutation(api.projects.adminUpdate, { id: first._id, summary: "" }),
        "summary",
      );
      await expectRejectedWithoutAudit(
        t,
        () => t.mutation(api.projects.adminRemove, { id: first._id }),
        "confirmDelete",
      );
      await expectRejectedWithoutAudit(
        t,
        () => t.mutation(api.projects.adminMove, { id: first._id, direction: "up" }),
        "already first",
      );
      await expectRejectedWithoutAudit(
        t,
        () => t.mutation(api.projects.adminMove, { id: second._id, direction: "down" }),
        "already last",
      );
      await expectRejectedWithoutAudit(
        t,
        () => base.mutation(api.projects.adminSetFeatured, { id: first._id, featured: true }),
        "Unauthenticated",
      );
      await expectRejectedWithoutAudit(
        t,
        () => base.mutation(api.projects.adminSetStatus, { id: first._id, status: "published" }),
        "Unauthenticated",
      );
    });
  });
});
