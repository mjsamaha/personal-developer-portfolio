"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import { Plus, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
import { ReorderButtons } from "@/components/admin/reorder-buttons";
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
  const move = useMutation(api.projects.adminMove);
  const setFeatured = useMutation(api.projects.adminSetFeatured);

  const filtered = filter !== "all";
  const categoryName = new Map(categories?.map((category) => [category._id, category.name]));

  // One in-flight change at a time; failures are named so the cause is clear.
  async function run(action: () => Promise<unknown>, failure: string) {
    setActionError(null);
    setBusy(true);
    try {
      await action();
    } catch (error) {
      setActionError(describeActionError(error, failure));
    } finally {
      setBusy(false);
    }
  }

  const onStatusChange = (id: Id<"projects">, title: string, status: EntryStatus) =>
    run(() => setStatus({ id, status }), `Could not change the status of ${title}`);
  const onMove = (id: Id<"projects">, title: string, direction: "up" | "down") =>
    run(() => move({ id, direction }), `Could not move ${title}`);
  const onFeatured = (id: Id<"projects">, title: string, featured: boolean) =>
    run(
      () => setFeatured({ id, featured }),
      `Could not ${featured ? "feature" : "unfeature"} ${title}`,
    );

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
        describes how far along it is. Featured projects are listed first, then the rest in this
        order. {filtered ? "Show all statuses to reorder." : "Use the arrows to change the order."}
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
          {projects.map((project, index) => (
            <li
              key={project._id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"
            >
              <ReorderButtons
                label={project.title}
                canMoveUp={index > 0}
                canMoveDown={index < projects.length - 1}
                onMove={(direction) => void onMove(project._id, project.title, direction)}
                disabled={filtered || busy}
              />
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
              <Button
                type="button"
                variant="outline"
                aria-pressed={project.featured}
                aria-label={`${project.featured ? "Unfeature" : "Feature"} ${project.title}`}
                onClick={() => void onFeatured(project._id, project.title, !project.featured)}
                disabled={busy}
              >
                <Star data-icon="inline-start" aria-hidden="true" />
                {project.featured ? "Unfeature" : "Feature"}
              </Button>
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
