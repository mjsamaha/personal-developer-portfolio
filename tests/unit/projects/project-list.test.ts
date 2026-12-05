import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProjectList } from "../../../components/projects/project-list";
import type { ProjectCardData } from "../../../components/projects/project-card";

const project = (overrides: Partial<ProjectCardData> = {}): ProjectCardData => ({
  _id: "p1",
  slug: "first-project",
  title: "First Project",
  summary: "What it does.",
  stage: "in-progress",
  featured: false,
  category: { slug: "web", name: "Web application" },
  technologies: [{ slug: "react", name: "React" }],
  ...overrides,
});

const render = (projects: ProjectCardData[], filtered = false) =>
  renderToStaticMarkup(createElement(ProjectList, { projects, filtered }));

describe("ProjectList", () => {
  it("shows a neutral explanation, not an error, when nothing is published", () => {
    const html = render([]);
    expect(html).toContain("No projects published yet");
    expect(html).not.toContain("<ul");
    expect(html).not.toContain('role="alert"');
  });

  it("distinguishes filters that match nothing and offers a way to clear them", () => {
    const html = render([], true);
    expect(html).toContain("No projects match these filters");
    expect(html).not.toContain("No projects published yet");
    expect(html).toContain('href="/projects"');
  });

  it("links each card to its detail address with a plain anchor", () => {
    const html = render([project(), project({ _id: "p2", slug: "second", title: "Second" })]);
    expect(html).toContain('href="/projects/first-project"');
    expect(html).toContain('href="/projects/second"');
    expect(html.indexOf("First Project")).toBeLessThan(html.indexOf("Second"));
  });

  it("shows the summary, category, and stage as text", () => {
    const html = render([project({ stage: "planned" })]);
    expect(html).toContain("What it does.");
    expect(html).toContain("Web application");
    expect(html).toContain("Planned");
    expect(html).toContain("Stage: ");
  });

  it("calls out featured projects with text", () => {
    expect(render([project({ featured: true })])).toContain("Featured");
    expect(render([project({ featured: false })])).not.toContain("Featured");
  });

  it("limits the technologies shown and counts the rest", () => {
    const technologies = ["A", "B", "C", "D", "E", "F", "G"].map((name) => ({
      slug: name.toLowerCase(),
      name,
    }));
    const html = render([project({ technologies })]);
    expect(html).toContain(">E<");
    expect(html).not.toContain(">F<");
    expect(html).toContain("and 2 more");
  });

  it("omits the technology list when a project has none", () => {
    expect(render([project({ technologies: [] })])).not.toContain("Technologies");
  });

  it("renders no images until cover support exists", () => {
    expect(render([project()])).not.toContain("<img");
  });
});
