import { ProjectCard, type ProjectCardData } from "@/components/projects/project-card";
import { buttonVariants } from "@/components/ui/button";
import { CLEAR_FILTERS_HREF } from "@/lib/projects/filters";

// A neutral state, not an error: nothing is published yet.
function NoProjects() {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold">No projects published yet</h2>
      <p className="max-w-[60ch] leading-[1.65] text-muted-foreground">
        Projects will appear here once they are published. Please check back soon.
      </p>
    </div>
  );
}

// Distinct from NoProjects: projects exist, but the chosen filters match none of them.
function NoMatches() {
  return (
    <div role="status" className="flex flex-col items-start gap-2">
      <h2 className="text-xl font-semibold">No projects match these filters</h2>
      <p className="max-w-[60ch] leading-[1.65] text-muted-foreground">
        Try removing a filter, or clear them all to see every project.
      </p>
      <a href={CLEAR_FILTERS_HREF} className={buttonVariants({ variant: "outline" })}>
        Clear all filters
      </a>
    </div>
  );
}

export function ProjectList({
  projects,
  filtered = false,
}: {
  projects: ProjectCardData[];
  filtered?: boolean;
}) {
  if (projects.length === 0) {
    return filtered ? <NoMatches /> : <NoProjects />;
  }

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {projects.map((project) => (
        <li key={project._id} className="flex min-w-0 flex-col [&>*]:flex-1">
          <ProjectCard project={project} />
        </li>
      ))}
    </ul>
  );
}
