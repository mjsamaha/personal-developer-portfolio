"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery } from "convex/react";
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
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  collectFieldErrors,
  Field,
  fieldErrorFrom,
  type FieldErrors,
} from "@/components/admin/portfolio/form-utils";
import { ReorderButtons } from "@/components/admin/reorder-buttons";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";
import { slugify } from "@/convex/lib/slugs";
import { validateSlug, validateTaxonomyName } from "@/convex/lib/validators";

type Entry = { _id: string; name: string; slug: string };

type Direction = "up" | "down";

// What the shared manager needs from either table; only categories have an order to change.
type TaxonomyApi = {
  entries: Entry[] | undefined;
  create: (name: string, slug: string | undefined) => Promise<unknown>;
  update: (id: string, name: string, slug: string) => Promise<unknown>;
  remove: (id: string) => Promise<unknown>;
  move?: (id: string, direction: Direction) => Promise<unknown>;
};

type Copy = {
  heading: string;
  singular: string;
  orderNote: string;
  inUseNote: string;
};

const SESSION_ERROR = "Your session may have expired or you may not have access.";

function validateEntry(name: string, slug: string): FieldErrors {
  return collectFieldErrors((check) => {
    check(() => validateTaxonomyName(name.trim()));
    if (slug.trim() !== "") {
      check(() => validateSlug("slug", slug.trim()));
    }
  });
}

export function CategoryManager() {
  const entries = useQuery(api.projectCategories.adminList, {});
  const create = useMutation(api.projectCategories.adminCreate);
  const update = useMutation(api.projectCategories.adminUpdate);
  const remove = useMutation(api.projectCategories.adminRemove);
  const move = useMutation(api.projectCategories.adminMove);

  return (
    <TaxonomyManager
      copy={{
        heading: "Categories",
        singular: "category",
        orderNote: "Visitors see categories in this order. Use the arrows to change it.",
        inUseNote: "A category used by any project cannot be deleted.",
      }}
      api={{
        entries,
        create: (name, slug) => create({ name, slug }),
        update: (id, name, slug) => update({ id: id as Id<"projectCategories">, name, slug }),
        remove: (id) => remove({ id: id as Id<"projectCategories"> }),
        move: (id, direction) => move({ id: id as Id<"projectCategories">, direction }),
      }}
    />
  );
}

export function TechnologyManager() {
  const entries = useQuery(api.projectTechnologies.adminList, {});
  const create = useMutation(api.projectTechnologies.adminCreate);
  const update = useMutation(api.projectTechnologies.adminUpdate);
  const remove = useMutation(api.projectTechnologies.adminRemove);

  return (
    <TaxonomyManager
      copy={{
        heading: "Technologies",
        singular: "technology",
        orderNote: "Technologies are always listed alphabetically.",
        inUseNote: "A technology used by any project cannot be deleted.",
      }}
      api={{
        entries,
        create: (name, slug) => create({ name, slug }),
        update: (id, name, slug) => update({ id: id as Id<"projectTechnologies">, name, slug }),
        remove: (id) => remove({ id: id as Id<"projectTechnologies"> }),
      }}
    />
  );
}

function TaxonomyManager({ copy, api: taxonomy }: { copy: Copy; api: TaxonomyApi }) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    const clientErrors = validateEntry(name, slug);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      return;
    }

    setBusy(true);
    try {
      await taxonomy.create(name, slug.trim() === "" ? undefined : slug.trim());
      setName("");
      setSlug("");
      setSlugEdited(false);
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      if (fieldError !== null && (fieldError.field === "name" || fieldError.field === "slug")) {
        setErrors({ [fieldError.field]: fieldError.message });
      } else {
        setFormError(
          `The ${copy.singular} could not be saved. ${SESSION_ERROR} Your input is still in the form.`,
        );
      }
    } finally {
      setBusy(false);
    }
  }

  // Resolves to whether the action succeeded, so callers can keep their editor open on failure.
  async function run(action: () => Promise<unknown>, failure: string) {
    setActionError(null);
    setBusy(true);
    try {
      await action();
      return true;
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      setActionError(
        fieldError !== null
          ? `${failure}: it ${fieldError.message}.`
          : `${failure}. ${SESSION_ERROR}`,
      );
      return false;
    } finally {
      setBusy(false);
    }
  }

  const { entries } = taxonomy;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">{copy.heading}</h1>

      <form onSubmit={add} noValidate className="flex max-w-3xl flex-col gap-4">
        <h2 className="text-lg font-semibold">Add a {copy.singular}</h2>
        <Field id={`${copy.singular}-name`} label="Name" error={errors.name}>
          <Input
            id={`${copy.singular}-name`}
            value={name}
            onChange={(event) => {
              setName(event.target.value);
              if (!slugEdited) {
                setSlug(slugify(event.target.value));
              }
            }}
            aria-invalid={errors.name ? true : undefined}
            autoComplete="off"
          />
        </Field>
        <Field
          id={`${copy.singular}-slug`}
          label="Slug"
          error={errors.slug}
          hint="Lowercase letters, numbers, and hyphens. Used in shareable filter links; renaming does not change it."
        >
          <Input
            id={`${copy.singular}-slug`}
            value={slug}
            onChange={(event) => {
              setSlug(event.target.value);
              setSlugEdited(true);
            }}
            aria-invalid={errors.slug ? true : undefined}
            aria-describedby={`${copy.singular}-slug-hint`}
            autoComplete="off"
            spellCheck={false}
          />
        </Field>
        {formError ? (
          <p role="alert" className="text-sm text-destructive">
            {formError}
          </p>
        ) : null}
        <div>
          <Button type="submit" className="min-h-10" disabled={busy}>
            Add {copy.singular}
          </Button>
        </div>
      </form>

      <p className="text-sm text-muted-foreground">
        {copy.orderNote} {copy.inUseNote}
      </p>
      {actionError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      ) : null}

      {entries === undefined ? (
        <Skeleton className="h-16 w-full max-w-3xl" />
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">No {copy.heading.toLowerCase()} yet.</p>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-2">
          {entries.map((entry, index) => (
            <EntryRow
              key={entry._id}
              entry={entry}
              singular={copy.singular}
              disabled={busy}
              reorder={
                taxonomy.move
                  ? {
                      canMoveUp: index > 0,
                      canMoveDown: index < entries.length - 1,
                      onMove: (direction) =>
                        void run(
                          () => taxonomy.move!(entry._id, direction),
                          `Could not move ${entry.name}`,
                        ),
                    }
                  : undefined
              }
              onRename={(nextName, nextSlug) =>
                run(
                  () => taxonomy.update(entry._id, nextName, nextSlug),
                  `Could not save ${entry.name}`,
                )
              }
              onDelete={() =>
                run(() => taxonomy.remove(entry._id), `Could not delete ${entry.name}`)
              }
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function EntryRow({
  entry,
  singular,
  disabled,
  reorder,
  onRename,
  onDelete,
}: {
  entry: Entry;
  singular: string;
  disabled: boolean;
  reorder?: {
    canMoveUp: boolean;
    canMoveDown: boolean;
    onMove: (direction: Direction) => void;
  };
  onRename: (name: string, slug: string) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(entry.name);
  const [slug, setSlug] = useState(entry.slug);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [open, setOpen] = useState(false);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clientErrors = validateEntry(name, slug);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      return;
    }
    if (await onRename(name, slug.trim())) {
      setEditing(false);
    }
  }

  if (editing) {
    return (
      <li className="rounded-lg border border-border p-3">
        <form onSubmit={save} noValidate className="flex flex-col gap-3">
          <Field id={`${entry._id}-name`} label="Name" error={errors.name}>
            <Input
              id={`${entry._id}-name`}
              value={name}
              onChange={(event) => setName(event.target.value)}
              aria-invalid={errors.name ? true : undefined}
              autoComplete="off"
            />
          </Field>
          <Field
            id={`${entry._id}-slug`}
            label="Slug"
            error={errors.slug}
            hint="Changing the slug breaks existing filter links."
          >
            <Input
              id={`${entry._id}-slug`}
              value={slug}
              onChange={(event) => setSlug(event.target.value)}
              aria-invalid={errors.slug ? true : undefined}
              aria-describedby={`${entry._id}-slug-hint`}
              autoComplete="off"
              spellCheck={false}
            />
          </Field>
          <div className="flex gap-2">
            <Button type="submit" className="min-h-10" disabled={disabled}>
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-10"
              onClick={() => {
                setEditing(false);
                setName(entry.name);
                setSlug(entry.slug);
                setErrors({});
              }}
            >
              Cancel
            </Button>
          </div>
        </form>
      </li>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3">
      {reorder ? (
        <ReorderButtons
          label={entry.name}
          canMoveUp={reorder.canMoveUp}
          canMoveDown={reorder.canMoveDown}
          onMove={reorder.onMove}
          disabled={disabled}
        />
      ) : null}
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-sm font-medium">{entry.name}</span>
        <span className="truncate text-sm text-muted-foreground">{entry.slug}</span>
      </div>
      <Button
        type="button"
        variant="outline"
        className="min-h-10"
        onClick={() => setEditing(true)}
        aria-label={`Rename ${entry.name}`}
        disabled={disabled}
      >
        Edit
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger
          render={<Button variant="destructive" className="min-h-10" />}
          aria-label={`Delete ${entry.name}`}
        >
          Delete
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete “{entry.name}”?</DialogTitle>
            <DialogDescription>
              This permanently deletes the {singular}. If a project uses it, the deletion is
              refused.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button
              variant="destructive"
              disabled={disabled}
              onClick={() => void onDelete().then(() => setOpen(false))}
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </li>
  );
}
