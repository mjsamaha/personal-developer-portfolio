import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { fetchQuery } from "convex/nextjs";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";
import { api } from "@/convex/_generated/api";
import { ProjectList } from "@/components/projects/project-list";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export const metadata: Metadata = {
  title: "Projects",
  description: "Software projects, with their goals, features, and technology.",
};

// Published state must be read on every request: a project that is unpublished has to disappear
// from the next load, so nothing here is cached and the data is not part of the static shell.
async function PublishedProjects() {
  await connection();
  const { projects } = await fetchQuery(api.projects.listPublished, {});
  return <ProjectList projects={projects} />;
}

function ProjectsFallback() {
  return (
    <div aria-hidden="true" className="grid gap-4 sm:grid-cols-2">
      <Skeleton className="h-44 w-full" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export default function ProjectsPage() {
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
          <PublishedProjects />
        </Suspense>
      </main>
    </div>
  );
}
