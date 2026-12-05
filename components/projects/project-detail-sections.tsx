import type { ReactNode } from "react";
import { MarkdownContent } from "@/components/markdown-content";
import { ExternalLink } from "@/components/portfolio/external-link";
import { StageLabel, type ProjectStage } from "@/components/projects/stage-label";
import { Badge } from "@/components/ui/badge";

export type ProjectDetailData = {
  title: string;
  summary: string;
  description: string;
  objectives?: string;
  features: string[];
  architecture?: string;
  repoUrl?: string;
  liveUrl?: string;
  documentationUrl?: string;
  stage: ProjectStage;
  releaseInfo?: string;
  category: { slug: string; name: string };
  technologies: Array<{ slug: string; name: string }>;
};

const hasText = (value: string | undefined): value is string =>
  value !== undefined && value.trim() !== "";

// Links are validated as https when saved. This also refuses anything else at render time, so a
// bad stored value (for example a script URL) can never become a clickable link.
function secureUrl(value: string | undefined) {
  if (!hasText(value)) {
    return null;
  }
  try {
    return new URL(value).protocol === "https:" ? value : null;
  } catch {
    return null;
  }
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const headingId = `${id}-heading`;
  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-2xl leading-[1.3] font-semibold tracking-[-0.01em]">
        {title}
      </h2>
      {children}
    </section>
  );
}

// Every optional section is left out entirely when it has nothing to show, with no empty heading.
export function ProjectDetailSections({ project }: { project: ProjectDetailData }) {
  const features = project.features.filter(hasText);
  const links = [
    { label: "Repository", url: secureUrl(project.repoUrl) },
    { label: "Live application", url: secureUrl(project.liveUrl) },
    { label: "Documentation", url: secureUrl(project.documentationUrl) },
  ].flatMap(({ label, url }) => (url === null ? [] : [{ label, url }]));

  return (
    <article className="flex flex-col gap-10">
      <header className="flex flex-col gap-4">
        <h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere] sm:text-5xl">
          {project.title}
        </h1>
        <p className="max-w-[60ch] text-lg leading-[1.6] text-muted-foreground">
          {project.summary}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <StageLabel stage={project.stage} />
          <span aria-hidden="true">·</span>
          <span>
            <span className="sr-only">Category: </span>
            {project.category.name}
          </span>
        </p>
      </header>

      <MarkdownContent content={project.description} variant="reading" demoteHeadings />

      {project.technologies.length > 0 ? (
        <Section id="technology" title="Technology stack">
          <ul className="flex flex-wrap gap-2">
            {project.technologies.map((technology) => (
              <li key={technology.slug}>
                <Badge variant="outline" size="lg">
                  {technology.name}
                </Badge>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}

      {hasText(project.objectives) ? (
        <Section id="objectives" title="Objectives">
          <MarkdownContent content={project.objectives} variant="reading" demoteHeadings />
        </Section>
      ) : null}

      {features.length > 0 ? (
        <Section id="features" title="Features">
          <ul className="flex max-w-[68ch] list-disc flex-col gap-1.5 pl-6 leading-[1.65]">
            {features.map((feature, index) => (
              <li key={`${index}-${feature}`}>{feature}</li>
            ))}
          </ul>
        </Section>
      ) : null}

      {hasText(project.architecture) ? (
        <Section id="architecture" title="Architecture">
          <MarkdownContent content={project.architecture} variant="reading" demoteHeadings />
        </Section>
      ) : null}

      {hasText(project.releaseInfo) ? (
        <Section id="release" title="Release">
          <p className="leading-[1.65]">{project.releaseInfo}</p>
        </Section>
      ) : null}

      {links.length > 0 ? (
        <Section id="links" title="Links">
          <ul className="flex flex-wrap gap-2">
            {links.map((link) => (
              <li key={link.label}>
                <ExternalLink href={link.url}>{link.label}</ExternalLink>
              </li>
            ))}
          </ul>
        </Section>
      ) : null}
    </article>
  );
}
