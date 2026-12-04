import { describe, expect, it } from "vitest";
import { buildHeroActions, buildSectionNav } from "../../../lib/portfolio/nav";

const none = { experiences: [], education: [], skills: [], certifications: [], hasContact: false };

describe("buildSectionNav", () => {
  it("has no entries when nothing is published", () => {
    expect(buildSectionNav(none)).toEqual([]);
  });

  it("lists only the sections that will render, in page order", () => {
    const nav = buildSectionNav({ ...none, skills: [{}], experiences: [{}], hasContact: true });
    expect(nav.map((item) => item.id)).toEqual(["experience", "skills", "contact"]);
  });

  it("includes every section when everything is published", () => {
    const nav = buildSectionNav({
      experiences: [{}],
      education: [{}],
      skills: [{}],
      certifications: [{}],
      hasContact: true,
    });
    expect(nav.map((item) => item.label)).toEqual([
      "Experience",
      "Education",
      "Skills",
      "Certifications",
      "Contact",
    ]);
  });
});

describe("buildHeroActions", () => {
  it("links to contact and experience only when those sections render", () => {
    const both = buildHeroActions(
      buildSectionNav({ ...none, experiences: [{}], hasContact: true }),
    );
    expect(both).toEqual({
      primary: { label: "Get in touch", href: "#contact" },
      secondary: { label: "View experience", href: "#experience" },
    });
  });

  it("drops an action whose destination is missing without promoting the other", () => {
    const contactOnly = buildHeroActions(buildSectionNav({ ...none, hasContact: true }));
    expect(contactOnly.primary).toEqual({ label: "Get in touch", href: "#contact" });
    expect(contactOnly.secondary).toBeUndefined();

    const experienceOnly = buildHeroActions(buildSectionNav({ ...none, experiences: [{}] }));
    expect(experienceOnly.primary).toBeUndefined();
    expect(experienceOnly.secondary).toEqual({ label: "View experience", href: "#experience" });
  });

  it("has no actions when neither destination renders", () => {
    const actions = buildHeroActions(buildSectionNav({ ...none, skills: [{}], education: [{}] }));
    expect(actions).toEqual({ primary: undefined, secondary: undefined });
  });
});
