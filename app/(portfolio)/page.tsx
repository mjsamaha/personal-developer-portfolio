import type { Metadata } from "next";
import { fetchQuery } from "convex/nextjs";
import { connection } from "next/server";
import { api } from "@/convex/_generated/api";
import { CertificationsSection } from "@/components/portfolio/certifications-section";
import { ContactSection } from "@/components/portfolio/contact-section";
import { EducationSection } from "@/components/portfolio/education-section";
import { ExperienceSection } from "@/components/portfolio/experience-section";
import { ProfileIntro } from "@/components/portfolio/profile-intro";
import { SiteFooter } from "@/components/portfolio/site-footer";
import { SiteHeader } from "@/components/portfolio/site-header";
import { SkillsSection } from "@/components/portfolio/skills-section";
import { hasContactDetails, safeContactLinks } from "@/lib/portfolio/contact";
import { toIsoDate } from "@/lib/portfolio/dates";
import { hasPublishedContent } from "@/lib/portfolio/has-published-content";
import { buildHeroActions, buildSectionNav } from "@/lib/portfolio/nav";

async function fetchPublishedProfile() {
  await connection();
  return fetchQuery(api.profile.getPublished, {});
}

async function fetchPublishedPortfolio() {
  await connection();
  const [profile, experiences, education, skills, certifications] = await Promise.all([
    fetchQuery(api.profile.getPublished, {}),
    fetchQuery(api.experiences.listPublished, {}),
    fetchQuery(api.education.listPublished, {}),
    fetchQuery(api.skills.listPublished, {}),
    fetchQuery(api.certifications.listPublished, {}),
  ]);
  return { profile, experiences, education, skills, certifications };
}

export async function generateMetadata(): Promise<Metadata> {
  const profile = await fetchPublishedProfile();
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
    <main className="flex min-h-svh flex-col items-center justify-center gap-3 p-6 text-center">
      <h1 className="text-[2.5rem] leading-[1.1] font-semibold tracking-[-0.01em] md:text-5xl">
        Nothing published yet
      </h1>
      <p className="max-w-prose text-muted-foreground">
        Profile content is not published yet. Please check back soon.
      </p>
    </main>
  );
}

export default async function HomePage() {
  const { profile, experiences, education, skills, certifications } =
    await fetchPublishedPortfolio();

  if (!hasPublishedContent({ profile, experiences, education, skills, certifications })) {
    return <EmptyState />;
  }

  // Computed after the request-time reads above so they are never frozen into a prerender.
  const now = new Date();
  const today = toIsoDate(now);

  const name = profile?.displayName ?? "Portfolio";
  const links = profile ? safeContactLinks(profile.links) : [];
  const hasContact = profile ? hasContactDetails(profile.email, profile.links) : false;
  const sections = buildSectionNav({ experiences, education, skills, certifications, hasContact });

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
        <ExperienceSection entries={experiences} />
        <EducationSection entries={education} />
        <SkillsSection skills={skills} />
        <CertificationsSection entries={certifications} today={today} />
        {profile ? <ContactSection email={profile.email} links={profile.links} /> : null}
      </main>
      <SiteFooter name={name} year={now.getUTCFullYear()} links={links} />
    </div>
  );
}
