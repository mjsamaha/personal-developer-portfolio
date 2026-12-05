import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";
import schema from "../../convex/schema";
import { modules, type Status, type TestConvex } from "./helpers/admin-contract";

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
