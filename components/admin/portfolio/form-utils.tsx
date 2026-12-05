import type { ReactNode } from "react";
import { ConvexError } from "convex/values";
import type { ContentStatus } from "@/components/admin/status-badge";
import { Label } from "@/components/ui/label";

export type EntryStatus = ContentStatus;

export const STATUS_OPTIONS: ReadonlyArray<{ value: EntryStatus; label: string }> = [
  { value: "draft", label: "Draft" },
  { value: "review", label: "Review" },
  { value: "published", label: "Published" },
  { value: "archived", label: "Archived" },
];

export type FieldErrors = Record<string, string>;

export function fieldErrorFrom(error: unknown): { field: string; message: string } | null {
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

export function Field({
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

export function describedBy(id: string, error?: string, hint?: string) {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(Boolean);
  return ids.length > 0 ? ids.join(" ") : undefined;
}

// Runs the same validators the backend uses so every problem shows at once; only the first
// message per field is kept. Anything that is not a field error is a bug and is rethrown.
export function collectFieldErrors(run: (check: (validator: () => void) => void) => void) {
  const errors: FieldErrors = {};
  run((validator) => {
    try {
      validator();
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      if (fieldError === null) {
        throw error;
      }
      errors[fieldError.field] ??= fieldError.message;
    }
  });
  return errors;
}
