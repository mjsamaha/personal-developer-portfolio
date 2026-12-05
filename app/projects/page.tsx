import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { fetchQuery } from "convex/nextjs";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { ProjectFilters } from "@/components/projects/project-filters";
import { ProjectList } from "@/components/projects/project-list";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { hasActiveFilters, parseProjectFilters } from "@/lib/projects/filters";

export const metadata: Metadata = {
  title: "Projects",
  description: "Software projects, with their goals, features, and technology.",
};

type ProjectsPageProps = { searchParams: Promise<Record<string, string | string[] | undefined>> };

// Published state must be read on every request: a project that is unpublished has to disappear
// from the next load, so nothing here is cached and the data is not part of the static shell.
// The query string is request data too, so it is read here under Suspense, not in the shell.
async function PublishedProjects({ searchParams }: ProjectsPageProps) {
  await connection();
  const requested = parseProjectFilters(await searchParams);
  const { projects, options, activeFilters } = await fetchQuery(api.projects.listPublished, {
    ...(requested.categorySlug !== null && { categorySlug: requested.categorySlug }),
    ...(requested.technologySlugs.length > 0 && { technologySlugs: requested.technologySlugs }),
  });
  return (
    <>
      <ProjectFilters options={options} activeFilters={activeFilters} />
      <ProjectList projects={projects} filtered={hasActiveFilters(activeFilters)} />
    </>
  );
}

function ProjectsFallback() {
  return (
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export default function ProjectsPage({ searchParams }: ProjectsPageProps) {
  return (
    <div className="flex min-h-svh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <main id="main" className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-14">
        <div className="flex flex-col items-start gap-4">
          <Link href="/" className={buttonVariants({ variant: "ghost" })}>
            <ArrowLeft data-icon="inline-start" aria-hidden="true" />
            Back to portfolio
          </Link>
          <h1 className="text-[2.5rem] leading-[1.05] font-semibold tracking-[-0.01em] text-balance sm:text-5xl">
            Projects
          </h1>
        </div>
        <Suspense fallback={<ProjectsFallback />}>
          <PublishedProjects searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
