"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ProjectForm } from "@/components/admin/projects/project-form";
import { emptyProjectValues, toCreateArgs } from "@/components/admin/projects/project-form-values";
import { api } from "@/convex/_generated/api";

export default function NewProjectPage() {
  const router = useRouter();
  const create = useMutation(api.projects.adminCreate);
  const categories = useQuery(api.projectCategories.adminList, {});
  const technologies = useQuery(api.projectTechnologies.adminList, {});

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/projects"
        className={buttonVariants({ variant: "ghost", className: "w-fit" })}
      >
        <ArrowLeft aria-hidden="true" />
        Back to projects
      </Link>
      <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">New project</h1>
      <p className="text-sm text-muted-foreground">
        New projects start as drafts at the end of the list. Publish them from the edit page.
      </p>
      {categories === undefined || technologies === undefined ? (
        <Skeleton className="h-10 w-full max-w-3xl" />
      ) : (
        <ProjectForm
          mode="create"
          initial={emptyProjectValues}
          categories={categories}
          technologies={technologies}
          submitLabel="Create project"
          onSubmit={async (values) => {
            const created = await create(toCreateArgs(values));
            router.push(`/admin/projects/${created._id}`);
          }}
        />
      )}
    </div>
  );
}
