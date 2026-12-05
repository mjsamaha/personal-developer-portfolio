"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { STATUS_OPTIONS, type EntryStatus } from "@/components/admin/portfolio/form-utils";
import { StatusSelect } from "@/components/admin/portfolio/status-select";
import { describeActionError, RemoveProject } from "@/components/admin/projects/project-actions";
import { StageLabel } from "@/components/projects/stage-label";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type StatusFilter = "all" | EntryStatus;

const FILTER_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  ...STATUS_OPTIONS,
];

export default function AdminProjectsPage() {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const projects = useQuery(api.projects.adminList, filter === "all" ? {} : { status: filter });
  const categories = useQuery(api.projectCategories.adminList, {});
  const setStatus = useMutation(api.projects.adminSetStatus);

  const categoryName = new Map(categories?.map((category) => [category._id, category.name]));

  async function onStatusChange(id: Id<"projects">, title: string, status: EntryStatus) {
    setActionError(null);
    setBusy(true);
    try {
      await setStatus({ id, status });
    } catch (error) {
      setActionError(describeActionError(error, `Could not change the status of ${title}`));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">Projects</h1>
        <Link href="/admin/projects/new" className={buttonVariants()}>
          <Plus aria-hidden="true" />
          New project
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="project-status-filter">Filter by status</Label>
        <Select
          value={filter}
          onValueChange={(next) => {
            if (next !== null) {
              setFilter(next as StatusFilter);
              setActionError(null);
            }
          }}
          items={FILTER_OPTIONS}
        >
          <SelectTrigger id="project-status-filter" className="w-full max-w-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FILTER_OPTIONS.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <p className="text-sm text-muted-foreground">
        Visitors see only published projects. Status controls whether a project is public; stage
        describes how far along it is.
      </p>

      {actionError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      ) : null}

      {projects === undefined ? (
        <Skeleton className="h-16 w-full max-w-3xl" />
      ) : projects.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {filter === "all" ? "No projects yet." : "No projects have this status."}
        </p>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-2">
          {projects.map((project) => (
            <li
              key={project._id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="truncate text-sm font-medium">{project.title}</span>
                  {project.featured ? <Badge variant="outline">Featured</Badge> : null}
                </span>
                <span className="truncate text-sm text-muted-foreground">
                  <StageLabel stage={project.stage} />
                  {categoryName.get(project.categoryId)
                    ? ` · ${categoryName.get(project.categoryId)}`
                    : null}
                </span>
              </div>
              <StatusSelect
                status={project.status}
                label={project.title}
                onChange={(status) => void onStatusChange(project._id, project.title, status)}
                disabled={busy}
              />
              <Link
                href={`/admin/projects/${project._id}`}
                className={buttonVariants({ variant: "outline" })}
                aria-label={`Edit ${project.title}`}
              >
                Edit
              </Link>
              <RemoveProject project={project} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
