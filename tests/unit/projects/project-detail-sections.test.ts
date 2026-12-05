import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  ProjectDetailSections,
  type ProjectDetailData,
} from "../../../components/projects/project-detail-sections";

const minimal: ProjectDetailData = {
  title: "Minimal Project",
  summary: "Just the required fields.",
  description: "Plain description.",
  features: [],
  stage: "planned",
  category: { slug: "web", name: "Web application" },
  technologies: [],
};

const full: ProjectDetailData = {
  ...minimal,
  title: "Full Project",
  description: "# Overview\n\nSome **bold** text and a [link](https://example.com).",
  objectives: "Learn *a lot*.",
  features: ["First feature", "Second feature"],
  architecture: "Edge functions and a database.",
  repoUrl: "https://github.com/example/full",
  liveUrl: "https://full.example.com",
  documentationUrl: "https://docs.example.com",
  stage: "released",
  releaseInfo: "v1.2.0, January 2026",
  technologies: [
    { slug: "convex", name: "Convex" },
    { slug: "react", name: "React" },
  ],
};

const render = (project: ProjectDetailData) =>
  renderToStaticMarkup(createElement(ProjectDetailSections, { project }));
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("ProjectDetailSections", () => {
  it("shows every section, each under its own heading, for a fully populated project", () => {
    const html = render(full);

    expect(count(html, "<h1")).toBe(1);
    for (const heading of [
      "Technology stack",
      "Objectives",
      "Features",
      "Architecture",
      "Release",
      "Links",
    ]) {
      expect(html).toContain(`>${heading}</h2>`);
    }
    expect(html).toContain("<strong>bold</strong>");
    expect(html).toContain("<em>a lot</em>");
    expect(html).toContain("<li>First feature</li>");
    expect(html).toContain("v1.2.0, January 2026");
    expect(html).toContain("Convex");
    expect(html).toContain("Stage: </span>Released");
  });

  it("keeps features in the admin's order as a list", () => {
    const html = render(full);
    expect(html.indexOf("First feature")).toBeLessThan(html.indexOf("Second feature"));
    expect(html).toMatch(/<ul[^>]*>\s*<li>First feature<\/li>/);
  });

  it("omits every optional section and link of a minimal project with no empty heading", () => {
    const html = render(minimal);

    expect(html).toContain("Plain description.");
    expect(html).toContain("Planned");
    expect(count(html, "<h2")).toBe(0);
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("<ul");
    expect(html).not.toContain("opens in a new tab");
  });

  it("treats blank optional text and blank features as absent", () => {
    const html = render({
      ...minimal,
      objectives: "   ",
      architecture: "\n",
      releaseInfo: " ",
      features: ["", "  "],
    });
    expect(count(html, "<h2")).toBe(0);
  });

  it("shows only the links that are present", () => {
    const html = render({ ...minimal, repoUrl: "https://github.com/example/only" });
    expect(html).toContain("Repository");
    expect(html).not.toContain("Live application");
    expect(html).not.toContain("Documentation");
    expect(count(html, "<a ")).toBe(1);
  });

  it("opens external links in a new tab without opener or referrer information", () => {
    const html = render(full);
    expect(count(html, 'target="_blank"')).toBe(3);
    expect(count(html, 'rel="noopener noreferrer"')).toBeGreaterThanOrEqual(3);
    expect(count(html, 'referrerPolicy="no-referrer"')).toBeGreaterThanOrEqual(3);
    expect(html).toContain('href="https://github.com/example/full"');
  });

  it("never turns a non-https stored link into a clickable link", () => {
    const html = render({
      ...minimal,
      repoUrl: "javascript:alert(1)",
      liveUrl: "http://insecure.example.com",
      documentationUrl: "not a url",
    });
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("javascript:");
    expect(html).not.toContain("insecure.example.com");
  });

  it("renders markup and script in Markdown fields as inert text", () => {
    const html = render({
      ...minimal,
      description: "<script>alert('x')</script>\n\n<img src=x onerror=alert(1)>",
      objectives: "<b onclick=alert(1)>click</b> ![pixel](https://example.com/p.png)",
      architecture: "[bad](javascript:alert(1))",
    });
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).not.toContain("<b ");
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain("&lt;script&gt;");
  });

  it("separates the development stage from any publishing state", () => {
    const html = render(minimal);
    expect(html).not.toMatch(/published|draft|review/i);
  });
});
