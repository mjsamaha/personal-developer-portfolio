import { describe, expect, it } from "vitest";
import { buildSectionNav } from "../../../lib/portfolio/nav";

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
