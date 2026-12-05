export type SectionNavItem = { id: string; label: string };

// The projects list is its own page rather than a section, so it sits beside the section links.
export const PROJECTS_LINK = { label: "Projects", href: "/projects" } as const;
export type SectionRegistration = SectionNavItem & { visible: boolean };

// Only sections that will actually render get a nav entry, in page order.
export function buildSectionNav(sections: readonly SectionRegistration[]): SectionNavItem[] {
  const visible = sections.filter((section) => section.visible);
  const seen = new Set<string>();

  for (const section of visible) {
    if (seen.has(section.id)) {
      throw new Error(`Duplicate section id: ${section.id}`);
    }
    seen.add(section.id);
  }

  return visible.map(({ id, label }) => ({ id, label }));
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
