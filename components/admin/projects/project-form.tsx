"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MarkdownContent } from "@/components/markdown-content";
import {
  describedBy,
  Field,
  fieldErrorFrom,
  type FieldErrors,
} from "@/components/admin/portfolio/form-utils";
import {
  formFieldName,
  STAGE_OPTIONS,
  suggestSlug,
  validateProjectForm,
  type ProjectFormValues,
  type ProjectStageValue,
} from "@/components/admin/projects/project-form-values";
import type { Doc } from "@/convex/_generated/dataModel";

const SAVE_FAILED =
  "The change could not be saved. Your session may have expired or you may not have access. Your input is still in the form.";

type ProjectFormProps = {
  mode: "create" | "edit";
  initial: ProjectFormValues;
  categories: Doc<"projectCategories">[];
  technologies: Doc<"projectTechnologies">[];
  submitLabel: string;
  savedMessage?: string;
  onSubmit: (values: ProjectFormValues) => Promise<void>;
};

type TextFieldName =
  "title" | "slug" | "summary" | "repoUrl" | "liveUrl" | "documentationUrl" | "releaseInfo";

type MarkdownFieldName = "description" | "objectives" | "architecture" | "features";

function TextField({
  name,
  label,
  hint,
  type = "text",
  value,
  error,
  onChange,
}: {
  name: TextFieldName;
  label: string;
  hint?: string;
  type?: "text" | "url";
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const id = `project-${name}`;
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <Input
        id={id}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        autoComplete="off"
        spellCheck={false}
      />
    </Field>
  );
}

// The preview renders from the unsaved text, so nothing is written until the form is saved.
function MarkdownField({
  name,
  label,
  hint,
  rows,
  preview = true,
  value,
  error,
  onChange,
}: {
  name: MarkdownFieldName;
  label: string;
  hint?: string;
  rows: number;
  preview?: boolean;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  const id = `project-${name}`;
  return (
    <Field id={id} label={label} error={error} hint={hint}>
      <Textarea
        id={id}
        value={value}
        rows={rows}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, error, hint)}
        className="min-h-32"
      />
      {preview && value.trim() !== "" ? (
        <div
          className="mt-2 rounded-lg border border-border p-4"
          role="region"
          aria-label={`${label} preview`}
        >
          <p className="mb-2 text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Preview (not saved)
          </p>
          <MarkdownContent content={value} />
        </div>
      ) : null}
    </Field>
  );
}

export function ProjectForm({
  mode,
  initial,
  categories,
  technologies,
  submitLabel,
  savedMessage,
  onSubmit,
}: ProjectFormProps) {
  const [values, setValues] = useState<ProjectFormValues>(initial);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  // A new project's address follows its title until the author edits the address themselves.
  const [slugEdited, setSlugEdited] = useState(mode === "edit");

  function change(next: Partial<ProjectFormValues>) {
    setValues((current) => ({ ...current, ...next }));
    setSaved(false);
  }

  function toggleTechnology(id: string, checked: boolean) {
    change({
      technologyIds: checked
        ? [...values.technologyIds, id]
        : values.technologyIds.filter((existing) => existing !== id),
    });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const clientErrors = validateProjectForm(values);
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
      const field = fieldError === null ? null : formFieldName(fieldError.field);
      if (fieldError !== null && field !== null && field in values) {
        setErrors({ [field]: fieldError.message });
      } else {
        // Input stays in the form so nothing is lost if the session expired.
        setFormError(SAVE_FAILED);
      }
    } finally {
      setSaving(false);
    }
  }

  const slugHint =
    mode === "create"
      ? "Lowercase letters, numbers, and hyphens. Proposed from the title; edit it if you like."
      : "Lowercase letters, numbers, and hyphens. Changing it changes the project's public address.";

  return (
    <form onSubmit={submit} noValidate className="flex max-w-3xl flex-col gap-6">
      <TextField
        name="title"
        label="Title"
        value={values.title}
        error={errors.title}
        onChange={(title) => change(slugEdited ? { title } : { title, slug: suggestSlug(title) })}
      />
      <TextField
        name="slug"
        label="Slug"
        hint={slugHint}
        value={values.slug}
        error={errors.slug}
        onChange={(slug) => {
          setSlugEdited(true);
          change({ slug });
        }}
      />
      <TextField
        name="summary"
        label="Summary"
        hint="One or two sentences shown on the project card."
        value={values.summary}
        error={errors.summary}
        onChange={(summary) => change({ summary })}
      />

      <div className="flex flex-wrap gap-6">
        <Field id="project-categoryId" label="Category" error={errors.categoryId}>
          {categories.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No categories exist yet.{" "}
              <Link href="/admin/projects/categories" className="text-primary underline">
                Create a category
              </Link>{" "}
              before saving a project.
            </p>
          ) : (
            <Select
              value={values.categoryId === "" ? null : values.categoryId}
              onValueChange={(next) => {
                if (next !== null) {
                  change({ categoryId: next });
                }
              }}
              items={categories.map((category) => ({ value: category._id, label: category.name }))}
            >
              <SelectTrigger
                id="project-categoryId"
                className="w-56"
                aria-invalid={errors.categoryId ? true : undefined}
              >
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category._id} value={category._id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>

        <Field id="project-stage" label="Stage" error={errors.stage}>
          <Select
            value={values.stage}
            onValueChange={(next) => {
              if (next !== null) {
                change({ stage: next as ProjectStageValue });
              }
            }}
            items={STAGE_OPTIONS}
          >
            <SelectTrigger id="project-stage" className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STAGE_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium">Technologies</legend>
        {technologies.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No technologies exist yet.{" "}
            <Link href="/admin/projects/technologies" className="text-primary underline">
              Add technologies
            </Link>
            .
          </p>
        ) : (
          <ul className="flex flex-wrap gap-x-6 gap-y-1">
            {technologies.map((technology) => {
              const id = `project-technology-${technology._id}`;
              return (
                <li key={technology._id} className="flex min-h-10 items-center gap-2">
                  <input
                    id={id}
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={values.technologyIds.includes(technology._id)}
                    onChange={(event) => toggleTechnology(technology._id, event.target.checked)}
                  />
                  <label htmlFor={id} className="text-sm">
                    {technology.name}
                  </label>
                </li>
              );
            })}
          </ul>
        )}
        {errors.technologyIds ? (
          <p className="text-sm text-destructive">Technologies: {errors.technologyIds}</p>
        ) : null}
      </fieldset>

      <MarkdownField
        name="description"
        label="Description"
        hint="Markdown. Images are not rendered here; attach them as project images."
        rows={10}
        value={values.description}
        error={errors.description}
        onChange={(description) => change({ description })}
      />
      <MarkdownField
        name="objectives"
        label="Objectives (optional)"
        hint="Markdown."
        rows={6}
        value={values.objectives}
        error={errors.objectives}
        onChange={(objectives) => change({ objectives })}
      />
      <MarkdownField
        name="features"
        label="Features (optional)"
        hint="One feature per line, up to 20."
        rows={5}
        preview={false}
        value={values.features}
        error={errors.features}
        onChange={(features) => change({ features })}
      />
      <MarkdownField
        name="architecture"
        label="Architecture (optional)"
        hint="Markdown."
        rows={8}
        value={values.architecture}
        error={errors.architecture}
        onChange={(architecture) => change({ architecture })}
      />

      <TextField
        name="repoUrl"
        label="Repository link (optional)"
        type="url"
        hint="Must start with https://."
        value={values.repoUrl}
        error={errors.repoUrl}
        onChange={(repoUrl) => change({ repoUrl })}
      />
      <TextField
        name="liveUrl"
        label="Live site link (optional)"
        type="url"
        hint="Must start with https://."
        value={values.liveUrl}
        error={errors.liveUrl}
        onChange={(liveUrl) => change({ liveUrl })}
      />
      <TextField
        name="documentationUrl"
        label="Documentation link (optional)"
        type="url"
        hint="Must start with https://."
        value={values.documentationUrl}
        error={errors.documentationUrl}
        onChange={(documentationUrl) => change({ documentationUrl })}
      />
      <TextField
        name="releaseInfo"
        label="Release information (optional)"
        value={values.releaseInfo}
        error={errors.releaseInfo}
        onChange={(releaseInfo) => change({ releaseInfo })}
      />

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
