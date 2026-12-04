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
