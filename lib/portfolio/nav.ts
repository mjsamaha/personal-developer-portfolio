export type SectionNavItem = { id: string; label: string };

type SectionNavInput = {
  experiences: readonly unknown[];
  education: readonly unknown[];
  skills: readonly unknown[];
  certifications: readonly unknown[];
  hasContact: boolean;
};

// Only sections that will actually render get a nav entry, in page order.
export function buildSectionNav(input: SectionNavInput): SectionNavItem[] {
  const items: Array<SectionNavItem | false> = [
    input.experiences.length > 0 && { id: "experience", label: "Experience" },
    input.education.length > 0 && { id: "education", label: "Education" },
    input.skills.length > 0 && { id: "skills", label: "Skills" },
    input.certifications.length > 0 && { id: "certifications", label: "Certifications" },
    input.hasContact && { id: "contact", label: "Contact" },
  ];

  return items.filter((item): item is SectionNavItem => item !== false);
}

export type HeroAction = { label: string; href: string };
export type HeroActions = { primary?: HeroAction; secondary?: HeroAction };

// Hero actions point at sections that will actually render, so they can never be dead links.
// A missing destination drops its action; the other one is not promoted in its place.
export function buildHeroActions(sections: readonly SectionNavItem[]): HeroActions {
  const renders = (id: string) => sections.some((section) => section.id === id);

  return {
    primary: renders("contact") ? { label: "Get in touch", href: "#contact" } : undefined,
    secondary: renders("experience")
      ? { label: "View experience", href: "#experience" }
      : undefined,
  };
}
