"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery } from "convex/react";
import type { DefaultFunctionArgs } from "convex/server";
import { ArrowLeft } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/portfolio/markdown-content";
import type {
  EntryApi,
  EntryConfig,
  EntryDoc,
  FieldConfig,
  FormValues,
} from "@/components/admin/portfolio/entry-config";
import {
  describedBy,
  Field,
  fieldErrorFrom,
  STATUS_OPTIONS,
  type EntryStatus,
  type FieldErrors,
} from "@/components/admin/portfolio/form-utils";
import { StatusBadge } from "@/components/admin/portfolio/status-badge";

const SAVE_FAILED =
  "The change could not be saved. Your session may have expired or you may not have access. Your input is still in the form.";

type PageProps<D extends EntryDoc, C extends DefaultFunctionArgs, U extends DefaultFunctionArgs> = {
  config: EntryConfig<D, C, U>;
  api: EntryApi<D, C, U>;
};

function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className={buttonVariants({ variant: "ghost", className: "w-fit" })}>
      <ArrowLeft aria-hidden="true" />
      {label}
    </Link>
  );
}

function FieldControl({
  field,
  value,
  error,
  onChange,
}: {
  field: FieldConfig;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const id = `entry-${field.name}`;
  const common = {
    id,
    value,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": describedBy(id, error, field.hint),
  } as const;

  return (
    <Field id={id} label={field.label} error={error} hint={field.hint}>
      {field.control === "markdown" ? (
        <Textarea
          {...common}
          onChange={(event) => onChange(event.target.value)}
          rows={8}
          className="min-h-32"
        />
      ) : (
        <Input
          {...common}
          type={field.control === "url" ? "url" : "text"}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          autoComplete="off"
          spellCheck={false}
        />
      )}
      {field.control === "markdown" && value.trim() !== "" ? (
        <div
          className="mt-2 rounded-lg border border-border p-4"
          aria-label={`${field.label} preview`}
        >
          <MarkdownContent content={value} />
        </div>
      ) : null}
    </Field>
  );
}

type EntryFormProps<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
> = {
  config: EntryConfig<D, C, U>;
  initial: FormValues;
  submitLabel: string;
  onSubmit: (values: FormValues) => Promise<void>;
  savedMessage?: string;
};

function EntryForm<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({ config, initial, submitLabel, onSubmit, savedMessage }: EntryFormProps<D, C, U>) {
  const [values, setValues] = useState<FormValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const clientErrors = config.validate(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      await onSubmit(values);
      setSaved(true);
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      if (fieldError !== null && config.fields.some((field) => field.name === fieldError.field)) {
        setErrors({ [fieldError.field]: fieldError.message });
      } else {
        // Input stays in the form so nothing is lost if the session expired.
        setFormError(SAVE_FAILED);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-6">
      {config.fields.map((field) => (
        <FieldControl
          key={field.name}
          field={field}
          value={values[field.name] ?? ""}
          error={errors[field.name]}
          onChange={(next) => {
            setValues((current) => ({ ...current, [field.name]: next }));
            setSaved(false);
          }}
        />
      ))}

      {formError ? (
        <p role="alert" className="text-sm text-destructive">
          {formError}
        </p>
      ) : null}
      {Object.keys(errors).length > 0 && !formError ? (
        <p role="alert" className="text-sm text-destructive">
          Fix the highlighted fields and save again. Nothing was saved.
        </p>
      ) : null}
      {saved && savedMessage ? (
        <p role="status" className="text-sm text-muted-foreground">
          {savedMessage}
        </p>
      ) : null}

      <div>
        <Button type="submit" className="min-h-10" disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </Button>
      </div>
    </form>
  );
}

export function EntryCreatePage<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({ config, api }: PageProps<D, C, U>) {
  const router = useRouter();
  // C and U are generic, so ReactMutation's conditional argument type cannot be resolved here.
  const create = useMutation(api.adminCreate) as unknown as (args: C) => Promise<unknown>;

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={config.basePath} label={`Back to ${config.heading.toLowerCase()}`} />
      <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">
        New {config.singular}
      </h1>
      <p className="text-sm text-muted-foreground">
        New entries start as drafts at the end of the list. Publish them from the edit page.
      </p>
      <EntryForm
        config={config}
        initial={config.initialValues(null)}
        submitLabel={`Create ${config.singular}`}
        onSubmit={async (values) => {
          await create(config.toCreateArgs(values));
          router.push(config.basePath);
        }}
      />
    </div>
  );
}

function StatusControl<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({ doc, api }: { doc: D; api: EntryApi<D, C, U> }) {
  const setStatus = useMutation(api.adminSetStatus);
  const [next, setNext] = useState<EntryStatus>(doc.status);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply() {
    setBusy(true);
    setError(null);
    try {
      await setStatus({ id: doc._id, status: next });
    } catch {
      setError("The status could not be changed. Your session may have expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="entry-status-heading" className="flex max-w-3xl flex-col gap-3">
      <h2 id="entry-status-heading" className="text-lg font-semibold">
        Status
      </h2>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        Current status: <StatusBadge status={doc.status} />
      </p>
      <p className="text-sm text-muted-foreground">
        Only published entries are visible to visitors.
      </p>
      <div className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="entry-status" className="text-sm font-medium">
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
            <SelectTrigger id="entry-status" className="w-48">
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
          disabled={busy || next === doc.status}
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

// Only a never-published draft can be deleted for good, and only after confirming by name.
// Everything else is archived and stays restorable by changing its status.
function RemoveControl<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({
  doc,
  name,
  config,
  api,
}: {
  doc: D;
  name: string;
  config: EntryConfig<D, C, U>;
  api: EntryApi<D, C, U>;
}) {
  const router = useRouter();
  const remove = useMutation(api.adminRemove);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (doc.status === "archived") {
    return null;
  }

  const deletable = doc.status === "draft" && doc.publishedAt === undefined;

  async function run() {
    setBusy(true);
    setError(null);
    try {
      await remove(deletable ? { id: doc._id, confirmDelete: true } : { id: doc._id });
      if (deletable) {
        router.push(config.basePath);
      }
      setOpen(false);
    } catch {
      setError("The entry could not be removed. Your session may have expired.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="entry-remove-heading" className="flex max-w-3xl flex-col gap-3">
      <h2 id="entry-remove-heading" className="text-lg font-semibold">
        Remove
      </h2>
      {deletable ? (
        <>
          <p className="text-sm text-muted-foreground">
            This draft has never been published, so it can be deleted permanently.
          </p>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger render={<Button variant="destructive" className="w-fit" />}>
              Delete permanently
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Delete “{name}”?</DialogTitle>
                <DialogDescription>
                  This permanently deletes the draft. It cannot be recovered.
                </DialogDescription>
              </DialogHeader>
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
                <Button variant="destructive" onClick={() => void run()} disabled={busy}>
                  {busy ? "Deleting…" : "Delete permanently"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Removing archives this entry. It is hidden from visitors and can be restored by changing
            its status.
          </p>
          <Button
            type="button"
            variant="outline"
            className="w-fit"
            onClick={() => void run()}
            disabled={busy}
          >
            {busy ? "Archiving…" : "Archive"}
          </Button>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

export function EntryEditPage<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({ config, api }: PageProps<D, C, U>) {
  const { id } = useParams<{ id: string }>();
  const entries = useQuery(api.adminList, {});
  const update = useMutation(api.adminUpdate) as unknown as (args: U) => Promise<unknown>;

  const doc = entries?.find((entry) => entry._id === id);

  return (
    <div className="flex flex-col gap-6">
      <BackLink href={config.basePath} label={`Back to ${config.heading.toLowerCase()}`} />
      {entries === undefined ? (
        <Skeleton className="h-10 w-full max-w-3xl" />
      ) : doc === undefined ? (
        <>
          <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">Not found</h1>
          <p className="text-sm text-muted-foreground">
            This {config.singular} does not exist or was deleted.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">
            Edit {config.singular}
          </h1>
          <p className="text-sm text-muted-foreground">{config.itemName(doc)}</p>
          <EntryForm
            key={doc._id}
            config={config}
            initial={config.initialValues(doc)}
            submitLabel={`Save ${config.singular}`}
            savedMessage="Changes saved."
            onSubmit={async (values) => {
              await update(config.toUpdateArgs(doc._id, values));
            }}
          />
          <StatusControl doc={doc} api={api} />
          <RemoveControl doc={doc} name={config.itemName(doc)} config={config} api={api} />
        </>
      )}
    </div>
  );
}
