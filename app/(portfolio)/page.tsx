import type { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import { fetchQuery } from "convex/nextjs";
import { cacheLife } from "next/cache";
import { api } from "@/convex/_generated/api";
import { CertificationsSection } from "@/components/portfolio/certifications-section";
import { ContactSection } from "@/components/portfolio/contact-section";
import { EducationSection } from "@/components/portfolio/education-section";
import { ExperienceSection } from "@/components/portfolio/experience-section";
import { ScrollEffects } from "@/components/portfolio/effects/scroll-effects";
import { ProfileIntro } from "@/components/portfolio/profile-intro";
import { SiteFooter } from "@/components/portfolio/site-footer";
import { SiteHeader } from "@/components/portfolio/site-header";
import { SkillsSection } from "@/components/portfolio/skills-section";
import { hasContactDetails, safeContactLinks } from "@/lib/portfolio/contact";
import { toIsoDate } from "@/lib/portfolio/dates";
import { hasPublishedContent } from "@/lib/portfolio/has-published-content";
import { buildHeroActions, buildSectionNav, type SectionRegistration } from "@/lib/portfolio/nav";

// Prerendered so the published content is in the initial response without JavaScript (FR-042).
// Cached for the "minutes" profile: newly published content appears within about a minute.
// The date is captured inside the cache scope because prerendering forbids reading it outside.
async function fetchPublishedPortfolio() {
  "use cache";
  cacheLife("minutes");

  const [profile, experiences, education, skills, certifications] = await Promise.all([
    fetchQuery(api.profile.getPublished, {}),
    fetchQuery(api.experiences.listPublished, {}),
    fetchQuery(api.education.listPublished, {}),
    fetchQuery(api.skills.listPublished, {}),
    fetchQuery(api.certifications.listPublished, {}),
  ]);
  const now = new Date();
  return {
    profile,
    experiences,
    education,
    skills,
    certifications,
    today: toIsoDate(now),
    year: now.getUTCFullYear(),
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { profile } = await fetchPublishedPortfolio();
  if (profile === null) {
    // Omitting the title lets the root layout supply the default.
    return {
      description: "A personal developer portfolio, with published content coming soon.",
    };
  }

  return {
    title: profile.displayName,
    description: profile.headline,
  };
}

function EmptyState() {
  return (
    <main className="flex min-h-svh flex-col justify-center">
      <div className="mx-auto flex w-full max-w-5xl flex-col items-start gap-3 px-6 py-14">
        <h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance sm:text-5xl">
          Nothing published yet
        </h1>
        <p className="max-w-[60ch] leading-[1.65] text-muted-foreground">
          Profile content is not published yet. Please check back soon.
        </p>
      </div>
    </main>
  );
}

type PageSectionRegistration = SectionRegistration & {
  render: () => ReactNode;
};

export default async function HomePage() {
  const { profile, experiences, education, skills, certifications, today, year } =
    await fetchPublishedPortfolio();

  if (!hasPublishedContent({ profile, experiences, education, skills, certifications })) {
    return <EmptyState />;
  }

  const name = profile?.displayName ?? "Portfolio";
  const links = profile ? safeContactLinks(profile.links) : [];
  const hasContact = profile ? hasContactDetails(profile.email, profile.links) : false;
  const sectionRegistrations: readonly PageSectionRegistration[] = [
    {
      id: "experience",
      label: "Experience",
      visible: experiences.length > 0,
      render: () => <ExperienceSection entries={experiences} />,
    },
    {
      id: "education",
      label: "Education",
      visible: education.length > 0,
      render: () => <EducationSection entries={education} />,
    },
    {
      id: "skills",
      label: "Skills",
      visible: skills.length > 0,
      render: () => <SkillsSection skills={skills} />,
    },
    {
      id: "certifications",
      label: "Certifications",
      visible: certifications.length > 0,
      render: () => <CertificationsSection entries={certifications} today={today} />,
    },
    {
      id: "contact",
      label: "Contact",
      visible: hasContact,
      render: () =>
        profile ? <ContactSection email={profile.email} links={profile.links} /> : null,
    },
  ];
  const sections = buildSectionNav(sectionRegistrations);
  const renderedSections = sectionRegistrations
    .filter((section) => section.visible)
    .map((section) => <Fragment key={section.id}>{section.render()}</Fragment>);

  return (
    <div id="top" className="flex min-h-svh flex-col">
      <SiteHeader name={name} sections={sections} />
      <main id="main" className="flex-1">
        {profile ? (
          <ProfileIntro
            profile={profile}
            skills={skills}
            actions={buildHeroActions(sections)}
            links={links.slice(0, 2)}
          />
        ) : (
          <h1 className="sr-only">Portfolio</h1>
        )}
        <ScrollEffects />
        {renderedSections}
      </main>
      <SiteFooter name={name} year={year} links={links} />
    </div>
  );
}
