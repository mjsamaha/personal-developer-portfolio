"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import {
  createLinkRow,
  ProfileLinkFields,
  type LinkRow,
} from "@/components/admin/portfolio/profile-link-fields";
import { api } from "@/convex/_generated/api";
import type { Doc } from "@/convex/_generated/dataModel";
import {
  fieldLimits,
  validateEmail,
  validateHttpsUrl,
  validateStringLength,
} from "@/convex/lib/validators";

type ProfileStatus = Doc<"profile">["status"];

const STATUS_OPTIONS: ReadonlyArray<{ value: ProfileStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "Review" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

type FormValues = {
  displayName: string;
  headline: string;
  bio: string;
  location: string;
  email: string;
  status: ProfileStatus;
};

type FieldErrors = Record<string, string>;

function fieldErrorFrom(error: unknown): { field: string; message: string } | null {
  if (!(error instanceof ConvexError)) {
    return null;
  }
  const data: unknown = error.data;
  if (
    typeof data === "object" &&
    data !== null &&
    "field" in data &&
    "message" in data &&
    typeof data.field === "string" &&
    typeof data.message === "string"
  ) {
    return { field: data.field, message: data.message };
  }
  return null;
}

// Runs the same validators the backend uses so every problem is shown at once.
function collectErrors(values: FormValues, links: LinkRow[]): FieldErrors {
  const errors: FieldErrors = {};
  const check = (run: () => void) => {
    try {
      run();
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      if (fieldError === null) {
        throw error;
      }
      errors[fieldError.field] ??= fieldError.message;
    }
  };

  check(() =>
    validateStringLength("displayName", values.displayName.trim(), fieldLimits.profile.displayName),
  );
  check(() =>
    validateStringLength("headline", values.headline.trim(), fieldLimits.profile.headline),
  );
  check(() => validateStringLength("bio", values.bio.trim(), fieldLimits.profile.bio));
  if (values.location.trim() !== "") {
    check(() =>
      validateStringLength("location", values.location.trim(), fieldLimits.profile.location),
    );
  }
  if (values.email.trim() !== "") {
    check(() => validateEmail("email", values.email.trim()));
  }
  links.forEach((link, index) => {
    check(() =>
      validateStringLength(
        `links[${index}].label`,
        link.label.trim(),
        fieldLimits.profile.linkLabel,
      ),
    );
    check(() => validateHttpsUrl(`links[${index}].url`, link.url.trim()));
  });

  return errors;
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {hint ? (
        <p id={`${id}-hint`} className="text-sm text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-destructive">
          {label}: {error}
        </p>
      ) : null}
    </div>
  );
}

function describedBy(id: string, error?: string, hint?: string) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

function ProfileForm({ initial }: { initial: Doc<"profile"> | null }) {
  const save = useMutation(api.profile.adminSave);

  const [values, setValues] = useState<FormValues>(() => ({
    displayName: initial?.displayName ?? "",
    headline: initial?.headline ?? "",
    bio: initial?.bio ?? "",
    location: initial?.location ?? "",
    email: initial?.email ?? "",
    status: initial?.status ?? "draft",
  }));
  const [links, setLinks] = useState<LinkRow[]>(() =>
    (initial?.links ?? []).map((link) => createLinkRow(link)),
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  function setValue<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues((current) => ({ ...current, [key]: value }));
    setSaved(false);
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaved(false);
    setFormError(null);

    const clientErrors = collectErrors(values, links);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) {
      return;
    }

    setSaving(true);
    try {
      await save({
        displayName: values.displayName,
        headline: values.headline,
        bio: values.bio,
        location: values.location.trim() === "" ? undefined : values.location,
        email: values.email.trim() === "" ? undefined : values.email,
        links: links.map(({ label, url, kind }) => ({ label, url, kind })),
        status: values.status,
      });
      setSaved(true);
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      if (fieldError !== null) {
        setErrors({ [fieldError.field]: fieldError.message });
      } else {
        // Input stays in the form so nothing is lost if the session expired.
        setFormError(
          "The profile could not be saved. Your session may have expired or you may not have access. Your changes are still in the form.",
        );
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex max-w-3xl flex-col gap-6">
      {initial === null ? (
        <p className="text-sm text-muted-foreground">
          The profile has not been created yet. Fill in the details and save to create it.
        </p>
      ) : null}

      <Field id="profile-displayName" label="Display name" error={errors.displayName}>
        <Input
          id="profile-displayName"
          value={values.displayName}
          onChange={(event) => setValue("displayName", event.target.value)}
          aria-invalid={errors.displayName ? true : undefined}
          aria-describedby={describedBy("profile-displayName", errors.displayName)}
          autoComplete="off"
        />
      </Field>

      <Field id="profile-headline" label="Headline" error={errors.headline}>
        <Input
          id="profile-headline"
          value={values.headline}
          onChange={(event) => setValue("headline", event.target.value)}
          aria-invalid={errors.headline ? true : undefined}
          aria-describedby={describedBy("profile-headline", errors.headline)}
          autoComplete="off"
        />
      </Field>

      <Field
        id="profile-bio"
        label="Biography"
        error={errors.bio}
        hint={`Markdown. ${values.bio.trim().length.toLocaleString("en-US")} / ${fieldLimits.profile.bio.max.toLocaleString("en-US")} characters.`}
      >
        <Textarea
          id="profile-bio"
          value={values.bio}
          onChange={(event) => setValue("bio", event.target.value)}
          aria-invalid={errors.bio ? true : undefined}
          aria-describedby={describedBy("profile-bio", errors.bio, "hint")}
          rows={10}
          className="min-h-40"
        />
      </Field>

      <section aria-labelledby="profile-bio-preview" className="flex flex-col gap-2">
        <h2 id="profile-bio-preview" className="text-sm font-medium">
          Biography preview
        </h2>
        <div className="rounded-lg border border-border p-4">
          {values.bio.trim() === "" ? (
            <p className="text-sm text-muted-foreground">Nothing to preview yet.</p>
          ) : (
            <MarkdownContent content={values.bio} />
          )}
        </div>
      </section>

      <Field id="profile-location" label="Location (optional)" error={errors.location}>
        <Input
          id="profile-location"
          value={values.location}
          onChange={(event) => setValue("location", event.target.value)}
          aria-invalid={errors.location ? true : undefined}
          aria-describedby={describedBy("profile-location", errors.location)}
          autoComplete="off"
        />
      </Field>

      <Field
        id="profile-email"
        label="Public email (optional)"
        error={errors.email}
        hint="Shown to visitors when the profile is published."
      >
        <Input
          id="profile-email"
          type="email"
          value={values.email}
          onChange={(event) => setValue("email", event.target.value)}
          aria-invalid={errors.email ? true : undefined}
          aria-describedby={describedBy("profile-email", errors.email, "hint")}
          autoComplete="off"
          spellCheck={false}
        />
      </Field>

      <ProfileLinkFields
        links={links}
        onChange={(next) => {
          setLinks(next);
          setSaved(false);
        }}
        errors={errors}
        disabled={saving}
      />

      <Field
        id="profile-status"
        label="Status"
        hint="Only a published profile is visible to visitors."
      >
        <Select
          value={values.status}
          onValueChange={(next) => {
            if (next !== null) {
              setValue("status", next as ProfileStatus);
            }
          }}
          items={STATUS_OPTIONS}
        >
          <SelectTrigger
            id="profile-status"
            aria-describedby="profile-status-hint"
            className="w-full max-w-xs"
          >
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
      </Field>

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
      {saved ? (
        <p role="status" className="text-sm text-muted-foreground">
          Profile saved.
        </p>
      ) : null}

      <div>
        <Button type="submit" className="min-h-10" disabled={saving}>
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}

export default function ProfileAdminPage() {
  const profile = useQuery(api.profile.adminGet);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">Profile</h1>
      {profile === undefined ? (
        <Skeleton className="h-10 w-full max-w-3xl" />
      ) : (
        <ProfileForm initial={profile} />
      )}
    </div>
  );
}
