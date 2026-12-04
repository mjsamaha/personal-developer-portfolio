import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ContactSection } from "../../../components/portfolio/contact-section";
import { splitEmail } from "../../../lib/portfolio/email";

const links = [
  { label: "Source code", url: "https://github.com/ada", kind: "github" as const },
  { label: "Resume site", url: "https://ada.example.com", kind: "website" as const },
];

const render = (props: Parameters<typeof ContactSection>[0]) =>
  renderToStaticMarkup(createElement(ContactSection, props));

describe("splitEmail", () => {
  it("splits at the last @", () => {
    expect(splitEmail("ada@example.com")).toEqual({ user: "ada", domain: "example.com" });
  });

  it("returns nothing for missing or malformed input", () => {
    expect(splitEmail(undefined)).toBeUndefined();
    expect(splitEmail("")).toBeUndefined();
    expect(splitEmail("no-at-sign")).toBeUndefined();
    expect(splitEmail("@example.com")).toBeUndefined();
    expect(splitEmail("ada@")).toBeUndefined();
  });
});

describe("ContactSection", () => {
  it("renders nothing when there is no email and no links", () => {
    expect(render({ links: [] })).toBe("");
  });

  it("never puts the full email address in the server-rendered markup", () => {
    const html = render({ email: "ada@example.com", links: [] });
    expect(html).not.toContain("ada@example.com");
    expect(html).not.toContain("mailto:");
    expect(html).toContain("ada [at] example [dot] com");
  });

  it("renders labelled links in saved order that open safely in a new tab", () => {
    const html = render({ links });
    expect(html.indexOf("Source code")).toBeLessThan(html.indexOf("Resume site"));
    expect(html).toContain("GitHub");
    expect(html).toContain("Website");
    expect(html).toContain('target="_blank"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('referrerPolicy="no-referrer"');
  });

  it("shows the kind only when the label does not already say it", () => {
    const same = render({
      links: [{ label: "GitHub", url: "https://github.com/ada", kind: "github" }],
    });
    expect(same.match(/GitHub/g)).toHaveLength(1);

    const different = render({ links: [links[0]] });
    expect(different).toContain("Source code");
    expect(different).toContain("GitHub");
  });

  it("skips links that are not https", () => {
    const html = render({
      links: [{ label: "Bad", url: "javascript:alert(1)", kind: "other" }, links[0]],
    });
    expect(html).not.toContain("Bad");
    expect(html).toContain("Source code");
  });

  it("omits the section when the only link is unsafe", () => {
    expect(render({ links: [{ label: "Bad", url: "http://example.com", kind: "other" }] })).toBe(
      "",
    );
  });
});
