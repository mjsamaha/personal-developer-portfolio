import { ProjectCard, type ProjectCardData } from "@/components/projects/project-card";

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

export function ProjectList({ projects }: { projects: ProjectCardData[] }) {
  if (projects.length === 0) {
    return <NoProjects />;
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
