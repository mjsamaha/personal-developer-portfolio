import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProjectFilters } from "../../../components/projects/project-filters";
import { hasActiveFilters, parseProjectFilters, projectsHref } from "../../../lib/projects/filters";

describe("parseProjectFilters", () => {
  it("reads the category and the comma-separated technologies", () => {
    expect(parseProjectFilters({ category: "web", tech: "react, astro,react,," })).toEqual({
      categorySlug: "web",
      technologySlugs: ["react", "astro"],
    });
  });

  it("treats missing, blank, and repeated parameters as no selection or the first value", () => {
    expect(parseProjectFilters({})).toEqual({ categorySlug: null, technologySlugs: [] });
    expect(parseProjectFilters({ category: " ", tech: "" })).toEqual({
      categorySlug: null,
      technologySlugs: [],
    });
    expect(parseProjectFilters({ category: ["web", "library"] }).categorySlug).toBe("web");
  });
});

describe("projectsHref", () => {
  it("builds a plain path and keeps the comma readable", () => {
    expect(projectsHref({ categorySlug: null, technologySlugs: [] })).toBe("/projects");
    expect(projectsHref({ categorySlug: "web", technologySlugs: ["react", "astro"] })).toBe(
      "/projects?category=web&tech=react,astro",
    );
  });

  it("reports whether anything is selected", () => {
    expect(hasActiveFilters({ categorySlug: null, technologySlugs: [] })).toBe(false);
    expect(hasActiveFilters({ categorySlug: null, technologySlugs: ["react"] })).toBe(true);
  });
});

describe("ProjectFilters", () => {
  const options = {
    categories: [
      { slug: "web", name: "Web" },
      { slug: "library", name: "Library" },
    ],
    technologies: [
      { slug: "astro", name: "Astro" },
      { slug: "react", name: "React" },
    ],
  };
  const render = (activeFilters: { categorySlug: string | null; technologySlugs: string[] }) =>
    renderToStaticMarkup(createElement(ProjectFilters, { options, activeFilters }));

  it("renders nothing when no options are offered", () => {
    const html = renderToStaticMarkup(
      createElement(ProjectFilters, {
        options: { categories: [], technologies: [] },
        activeFilters: { categorySlug: null, technologySlugs: [] },
      }),
    );
    expect(html).toBe("");
  });

  it("toggles each value while keeping the rest of the selection", () => {
    const html = render({ categorySlug: "web", technologySlugs: ["react"] });
    // Selected values link to their own removal, others to their addition.
    expect(html).toContain('href="/projects?tech=react"');
    expect(html).toContain('href="/projects?category=library&amp;tech=react"');
    expect(html).toContain('href="/projects?category=web&amp;tech=react,astro"');
    expect(html).toContain('href="/projects?category=web"');
  });

  it("marks the selection with text and offers a clear-all link only while filtering", () => {
    const active = render({ categorySlug: "web", technologySlugs: [] });
    expect(active).toContain("(selected)");
    expect(active).toContain('aria-current="true"');
    expect(active).toContain("Clear all filters");

    const idle = render({ categorySlug: null, technologySlugs: [] });
    expect(idle).not.toContain("(selected)");
    expect(idle).not.toContain("Clear all filters");
  });

  it("uses plain anchors, not prefetching client links or forms", () => {
    const html = render({ categorySlug: null, technologySlugs: [] });
    expect(html).not.toContain("<form");
    expect(html).not.toContain("<button");
  });
});
