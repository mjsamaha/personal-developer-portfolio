type PublishedPortfolio = {
  profile: unknown | null;
  experiences: readonly unknown[];
  education: readonly unknown[];
  skills: readonly unknown[];
  certifications: readonly unknown[];
};

// The page-wide empty state applies only when nothing at all is published (FR-003).
export function hasPublishedContent(portfolio: PublishedPortfolio): boolean {
  return (
    portfolio.profile !== null ||
    portfolio.experiences.length > 0 ||
    portfolio.education.length > 0 ||
    portfolio.skills.length > 0 ||
    portfolio.certifications.length > 0
  );
}
