"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "convex/react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  fieldErrorFrom,
  STATUS_OPTIONS,
  type EntryStatus,
} from "@/components/admin/portfolio/form-utils";
import { StatusBadge } from "@/components/admin/status-badge";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";

const SESSION_ERROR = "Your session may have expired or you may not have access.";

export function describeActionError(error: unknown, action: string) {
  const fieldError = fieldErrorFrom(error);
  return fieldError !== null
    ? `${action}: ${fieldError.field} ${fieldError.message}.`
    : `${action}. ${SESSION_ERROR}`;
}

// Only a never-published draft can be deleted for good; anything else is archived and stays
// restorable by changing its status.
export function isHardDeletable(project: Pick<Doc<"projects">, "status" | "publishedAt">) {
  return project.status === "draft" && project.publishedAt === undefined;
}

export function RemoveProject({
  project,
  onDeleted,
}: {
  project: Doc<"projects">;
  onDeleted?: () => void;
}) {
  const remove = useMutation(api.projects.adminRemove);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (project.status === "archived") {
    return null;
  }

  const deletable = isHardDeletable(project);
  const verb = deletable ? "Delete permanently" : "Archive";

  async function run() {
    setBusy(true);
    setError(null);
    try {
      await remove(deletable ? { id: project._id, confirmDelete: true } : { id: project._id });
      setOpen(false);
      if (deletable) {
        onDeleted?.();
      }
    } catch (caught) {
      setError(describeActionError(caught, `Could not ${verb.toLowerCase()} this project`));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant={deletable ? "destructive" : "outline"} className="w-fit" />}
        aria-label={`${verb} ${project.title}`}
      >
        {verb}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {deletable ? "Delete" : "Archive"} “{project.title}”?
          </DialogTitle>
          <DialogDescription>
            {deletable
              ? "This draft has never been published. Deleting it permanently removes it and cannot be undone."
              : "Archiving hides the project from visitors. You can restore it later by changing its status."}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button
            variant={deletable ? "destructive" : "default"}
            onClick={() => void run()}
            disabled={busy}
          >
            {busy ? "Working…" : verb}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ProjectStatusPanel({ project }: { project: Doc<"projects"> }) {
  const setStatus = useMutation(api.projects.adminSetStatus);
  const [next, setNext] = useState<EntryStatus>(project.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      await setStatus({ id: project._id, status: next });
    } catch (caught) {
      setError(describeActionError(caught, "The status could not be changed"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="project-status-heading" className="flex max-w-3xl flex-col gap-3">
      <h2 id="project-status-heading" className="text-lg font-semibold">
        Status
      </h2>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        Current status: <StatusBadge status={project.status} />
      </p>
      <p className="text-sm text-muted-foreground">
        Only published projects are visible to visitors. Publishing again keeps the original
        publication date.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="project-status" className="text-sm font-medium">
            Change status to
          </label>
          <Select
            value={next}
            onValueChange={(value) => {
              if (value !== null) {
                setNext(value as EntryStatus);
              }
            }}
            items={STATUS_OPTIONS}
          >
            <SelectTrigger id="project-status" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => void apply()}
          disabled={busy || next === project.status}
        >
          {busy ? "Updating…" : "Apply status"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </section>
  );
}

export function RemoveProjectPanel({ project }: { project: Doc<"projects"> }) {
  const router = useRouter();
  if (project.status === "archived") {
    return null;
  }
  return (
    <section aria-labelledby="project-remove-heading" className="flex max-w-3xl flex-col gap-3">
      <h2 id="project-remove-heading" className="text-lg font-semibold">
        Remove
      </h2>
      <p className="text-sm text-muted-foreground">
        {isHardDeletable(project)
          ? "This draft has never been published, so it can be deleted permanently."
          : "Removing archives this project. It is hidden from visitors and can be restored by changing its status."}
      </p>
      <RemoveProject project={project} onDeleted={() => router.push("/admin/projects")} />
    </section>
  );
}
