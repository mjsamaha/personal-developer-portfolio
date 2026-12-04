import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ProfileIntro } from "../../../components/portfolio/profile-intro";

const profile = {
  displayName: "Ada Example",
  headline: "Systems developer",
  bio: "I build reliable software for small teams.",
  location: "Halifax, NS",
};

const count = (html: string, needle: string) => html.split(needle).length - 1;

function render(props: Parameters<typeof ProfileIntro>[0]) {
  return renderToStaticMarkup(createElement(ProfileIntro, props));
}

describe("ProfileIntro initial HTML", () => {
  it("renders nothing without a published profile", () => {
    expect(render({ profile: null })).toBe("");
  });

  it("shows only published content, actions, and a single page heading", () => {
    const html = render({
      profile: {
        ...profile,
        bio: "# Notes\n\nI build **reliable** software.\n\nSecond paragraph.",
      },
      skills: [{ name: "Go" }, { name: "go" }, { name: "Rust" }, { name: "Linux" }, { name: "C" }],
      actions: {
        primary: { label: "Get in touch", href: "#contact" },
        secondary: { label: "View experience", href: "#experience" },
      },
      links: [{ label: "GitHub", url: "https://github.com/example", kind: "github" }],
    });

    expect(count(html, "<h1")).toBe(1);
    expect(html).toContain("Ada Example");
    expect(html).toContain("Systems developer");
    expect(html).toContain("Halifax, NS");
    expect(html).toContain("Technical interests");
    expect(html).toContain(">Go<");
    expect(html).toContain(">Rust<");
    expect(html).toContain(">Linux<");
    expect(html).not.toContain(">C<");
    expect(html).toContain('href="#contact"');
    expect(html).toContain('href="#experience"');
    expect(html).toContain('href="https://github.com/example"');
    // The full bio is still there, with its authored heading below the page heading.
    expect(html).toContain("Biography");
    expect(html).toContain("<h2");
    expect(html).toContain("Second paragraph.");
  });

  it("omits every optional piece instead of leaving placeholders", () => {
    const html = render({
      profile: { displayName: "Ada Example", headline: "Developer", bio: "Hi." },
    });

    expect(html).toContain("Ada Example");
    expect(html).not.toContain("Technical interests");
    expect(html).not.toContain("Biography");
    expect(html).not.toContain('href="#');
    expect(html).not.toContain("<ul");
    expect(html).not.toContain("<a ");
  });

  it("emits an action only for its own destination", () => {
    const html = render({
      profile,
      actions: { primary: { label: "Get in touch", href: "#contact" } },
    });

    expect(html).toContain("Get in touch");
    expect(html).not.toContain("View experience");
    expect(html).not.toContain('href="#experience"');
  });

  it("does not repeat a bio that the excerpt already shows in full", () => {
    const html = render({ profile });

    expect(count(html, "I build reliable software for small teams.")).toBe(1);
    expect(html).not.toContain("Biography");
  });

  it("keeps a long unbroken name intact and keeps the artwork out of assistive technology", () => {
    const name = "Wolfeschlegelsteinhausenbergerdorff".repeat(3);
    const html = render({ profile: { ...profile, displayName: name } });

    expect(html).toContain(name);
    expect(html).toContain('<svg viewBox="0 0 480 480"');
    expect(html).toMatch(/aria-hidden="true"[^>]*>\s*<svg/);
    expect(html).not.toContain("<title");
  });
});
