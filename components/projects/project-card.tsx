import { Star } from "lucide-react";
import { StageLabel, type ProjectStage } from "@/components/projects/stage-label";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export type ProjectCardData = {
  _id: string;
  slug: string;
  title: string;
  summary: string;
  stage: ProjectStage;
  featured: boolean;
  category: { slug: string; name: string };
  technologies: Array<{ slug: string; name: string }>;
};

const MAX_TECHNOLOGIES = 5;

// The whole card is one plain link to the detail page. It is deliberately not a prefetching
// client link, so a published project's data is never fetched ahead of an actual visit.
export function ProjectCard({ project }: { project: ProjectCardData }) {
  const shown = project.technologies.slice(0, MAX_TECHNOLOGIES);
  const hidden = project.technologies.length - shown.length;

  return (
    <Card className="relative min-w-0 [--card-spacing:--spacing(6)]">
      <CardHeader>
        <CardTitle
          role="heading"
          aria-level={2}
          className="text-xl leading-[1.35] font-semibold [overflow-wrap:anywhere]"
        >
          <a
            href={`/projects/${project.slug}`}
            className="rounded-md outline-none after:absolute after:inset-0 after:content-[''] hover:text-primary focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {project.title}
          </a>
        </CardTitle>
        <CardDescription className="text-base">{project.summary}</CardDescription>
        {project.featured ? (
          <CardAction>
            <Badge variant="secondary">
              <Star data-icon="inline-start" aria-hidden="true" />
              Featured
            </Badge>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted-foreground">
          <StageLabel stage={project.stage} />
          <span aria-hidden="true">·</span>
          <span>
            <span className="sr-only">Category: </span>
            {project.category.name}
          </span>
        </p>
        {shown.length > 0 ? (
          <ul aria-label="Technologies" className="flex flex-wrap gap-1.5">
            {shown.map((technology) => (
              <li key={technology.slug}>
                <Badge variant="outline">{technology.name}</Badge>
              </li>
            ))}
            {hidden > 0 ? (
              <li className="text-xs text-muted-foreground">
                <span aria-hidden="true">+{hidden}</span>
                <span className="sr-only">and {hidden} more</span>
              </li>
            ) : null}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  );
}
