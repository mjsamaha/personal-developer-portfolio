import { describe, expect, it } from "vitest";
import {
  buildHeroActions,
  buildSectionNav,
  type SectionRegistration,
} from "../../../lib/portfolio/nav";

function sections(overrides: Partial<Record<SectionRegistration["id"], boolean>> = {}) {
  return [
    { id: "experience", label: "Experience", visible: overrides.experience ?? false },
    { id: "education", label: "Education", visible: overrides.education ?? false },
    { id: "skills", label: "Skills", visible: overrides.skills ?? false },
    { id: "certifications", label: "Certifications", visible: overrides.certifications ?? false },
    { id: "contact", label: "Contact", visible: overrides.contact ?? false },
  ] as const satisfies readonly SectionRegistration[];
}

describe("buildSectionNav", () => {
  it("has no entries when nothing is published", () => {
    expect(buildSectionNav(sections())).toEqual([]);
  });

  it("lists only the sections that will render, in page order", () => {
    const nav = buildSectionNav(sections({ experience: true, skills: true, contact: true }));
    expect(nav.map((item) => item.id)).toEqual(["experience", "skills", "contact"]);
  });

  it("includes every section when everything is published", () => {
    const nav = buildSectionNav(
      sections({
        experience: true,
        education: true,
        skills: true,
        certifications: true,
        contact: true,
      }),
    );
    expect(nav.map((item) => item.label)).toEqual([
      "Experience",
      "Education",
      "Skills",
      "Certifications",
      "Contact",
    ]);
  });

  it("throws when visible sections reuse an id", () => {
    expect(() =>
      buildSectionNav([
        { id: "experience", label: "Experience", visible: true },
        { id: "experience", label: "Experience again", visible: true },
      ]),
    ).toThrow("Duplicate section id: experience");
  });

  it("supports adding a new section id without changing nav helpers", () => {
    const nav = buildSectionNav([
      ...sections({ experience: true }),
      { id: "sample", label: "Sample", visible: true },
    ]);
    expect(nav.map((item) => item.id)).toEqual(["experience", "sample"]);
  });

  it("omits a custom section when it is marked hidden", () => {
    const nav = buildSectionNav([{ id: "sample", label: "Sample", visible: false }]);
    expect(nav).toEqual([]);
  });
});

describe("buildHeroActions", () => {
  it("links to contact and experience only when those sections render", () => {
    const both = buildHeroActions(buildSectionNav(sections({ experience: true, contact: true })));
    expect(both).toEqual({
      primary: { label: "Get in touch", href: "#contact" },
      secondary: { label: "View experience", href: "#experience" },
    });
  });

  it("drops an action whose destination is missing without promoting the other", () => {
    const contactOnly = buildHeroActions(buildSectionNav(sections({ contact: true })));
    expect(contactOnly.primary).toEqual({ label: "Get in touch", href: "#contact" });
    expect(contactOnly.secondary).toBeUndefined();

    const experienceOnly = buildHeroActions(buildSectionNav(sections({ experience: true })));
    expect(experienceOnly.primary).toBeUndefined();
    expect(experienceOnly.secondary).toEqual({ label: "View experience", href: "#experience" });
  });

  it("has no actions when neither destination renders", () => {
    const actions = buildHeroActions(buildSectionNav(sections({ skills: true, education: true })));
    expect(actions).toEqual({ primary: undefined, secondary: undefined });
  });

  it("handles the explicit no-section state", () => {
    expect(buildHeroActions([])).toEqual({ primary: undefined, secondary: undefined });
  });
});
