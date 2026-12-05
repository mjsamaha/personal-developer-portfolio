import type { Metadata } from "next";
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { fetchQuery } from "convex/nextjs";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { ProjectDetailSections } from "@/components/projects/project-detail-sections";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type ProjectPageProps = { params: Promise<{ slug: string }> };

// Read on every request: a project that is unpublished has to disappear from the next load, so
// nothing is cached across requests. React's cache() only shares one lookup between the metadata
// and the page of the same request.
const getPublishedProject = cache(async (slug: string) => {
  await connection();
  return await fetchQuery(api.projects.getPublishedBySlug, { slug });
});

// A project that is not published, deleted, or unknown gets no project-specific metadata, and the
// same result for each of those cases, so nothing reveals whether the address ever existed.
export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (project === null) {
    return {};
  }
  return { title: project.title, description: project.summary };
}

async function PublishedProject({ params }: ProjectPageProps) {
  const { slug } = await params;
  const project = await getPublishedProject(slug);
  if (project === null) {
    notFound();
  }
  return <ProjectDetailSections project={project} />;
}

function ProjectFallback() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      <Skeleton className="h-12 w-2/3" />
      <Skeleton className="h-6 w-full max-w-xl" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}

export default function ProjectPage({ params }: ProjectPageProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <main id="main" className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 py-14">
        <div>
          <Link href="/projects" prefetch={false} className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            All projects
          </Link>
        </div>
        <Suspense fallback={<ProjectFallback />}>
          <PublishedProject params={params} />
        </Suspense>
      </main>
    </div>
  );
}
