"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ProjectStatusPanel,
  RemoveProjectPanel,
} from "@/components/admin/projects/project-actions";
import { ProjectForm } from "@/components/admin/projects/project-form";
import { projectToFormValues, toUpdateArgs } from "@/components/admin/projects/project-form-values";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function EditProjectPage() {
  const { id } = useParams<{ id: string }>();
  const projectId = id as Id<"projects">;
  const project = useQuery(api.projects.adminGet, { id: projectId });
  const categories = useQuery(api.projectCategories.adminList, {});
  const technologies = useQuery(api.projectTechnologies.adminList, {});
  const update = useMutation(api.projects.adminUpdate);

  const loading = project === undefined || categories === undefined || technologies === undefined;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/admin/projects"
        className={buttonVariants({ variant: "ghost", className: "w-fit" })}
      >
        <ArrowLeft aria-hidden="true" />
        Back to projects
      </Link>
      {loading ? (
        <Skeleton className="h-10 w-full max-w-3xl" />
      ) : project === null ? (
        <>
          <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">Not found</h1>
          <p className="text-sm text-muted-foreground">
            This project does not exist or was deleted.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">
            Edit project
          </h1>
          <p className="text-sm text-muted-foreground">{project.title}</p>
          <ProjectForm
            key={project._id}
            mode="edit"
            initial={projectToFormValues(project)}
            categories={categories}
            technologies={technologies}
            submitLabel="Save project"
            savedMessage="Changes saved."
            onSubmit={async (values) => {
              await update(toUpdateArgs(project._id, values));
            }}
          />
          {/* Reserved for the image panel added with project images. */}
          <ProjectStatusPanel project={project} />
          <RemoveProjectPanel project={project} />
        </>
      )}
    </div>
  );
}
