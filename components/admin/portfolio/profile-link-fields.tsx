"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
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

export type LinkKind = "github" | "linkedin" | "website" | "other";

export type LinkRow = {
  key: string;
  label: string;
  url: string;
  kind: LinkKind;
};

export const LINK_KIND_OPTIONS: ReadonlyArray<{ value: LinkKind; label: string }> = [
  { value: "github", label: "GitHub" },
  { value: "linkedin", label: "LinkedIn" },
  { value: "website", label: "Website" },
  { value: "other", label: "Other" },
];

// Row keys only need to be unique within the form; a counter keeps rendering deterministic.
let nextRowKey = 0;

export function createLinkRow(values?: Partial<Omit<LinkRow, "key">>): LinkRow {
  nextRowKey += 1;
  return { key: `link-row-${nextRowKey}`, label: "", url: "", kind: "website", ...values };
}

type ProfileLinkFieldsProps = {
  links: LinkRow[];
  onChange: (links: LinkRow[]) => void;
  errors?: Record<string, string>;
  disabled?: boolean;
};

export function ProfileLinkFields({
  links,
  onChange,
  errors = {},
  disabled = false,
}: ProfileLinkFieldsProps) {
  function update(index: number, patch: Partial<LinkRow>) {
    onChange(links.map((row, i) => (i === index ? { ...row, ...patch } : row)));
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= links.length) {
      return;
    }
    const next = [...links];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-3" disabled={disabled}>
      <legend className="text-sm font-medium">External links</legend>
      <p className="text-sm text-muted-foreground">
        Shown in the contact section in this order. Addresses must start with https://.
      </p>

      {links.length === 0 ? (
        <p className="text-sm text-muted-foreground">No links yet.</p>
      ) : (
        <ol className="flex flex-col gap-3">
          {links.map((row, index) => {
            const labelError = errors[`links[${index}].label`];
            const urlError = errors[`links[${index}].url`];
            const idBase = `profile-${row.key}`;

            return (
              <li
                key={row.key}
                className="flex flex-col gap-3 rounded-lg border border-border p-3 md:flex-row md:items-start"
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <Label htmlFor={`${idBase}-label`}>Label</Label>
                  <Input
                    id={`${idBase}-label`}
                    value={row.label}
                    onChange={(event) => update(index, { label: event.target.value })}
                    aria-invalid={labelError ? true : undefined}
                    aria-describedby={labelError ? `${idBase}-label-error` : undefined}
                    placeholder="Source code"
                    autoComplete="off"
                  />
                  {labelError ? (
                    <p id={`${idBase}-label-error`} className="text-sm text-destructive">
                      Label: {labelError}
                    </p>
                  ) : null}
                </div>

                <div className="flex min-w-0 flex-[2] flex-col gap-1">
                  <Label htmlFor={`${idBase}-url`}>Web address</Label>
                  <Input
                    id={`${idBase}-url`}
                    type="url"
                    value={row.url}
                    onChange={(event) => update(index, { url: event.target.value })}
                    aria-invalid={urlError ? true : undefined}
                    aria-describedby={urlError ? `${idBase}-url-error` : undefined}
                    placeholder="https://github.com/your-name"
                    autoComplete="off"
                    spellCheck={false}
                  />
                  {urlError ? (
                    <p id={`${idBase}-url-error`} className="text-sm text-destructive">
                      Web address: {urlError}
                    </p>
                  ) : null}
                </div>

                <div className="flex flex-col gap-1">
                  <Label htmlFor={`${idBase}-kind`}>Kind</Label>
                  <Select
                    value={row.kind}
                    onValueChange={(next) => {
                      if (next !== null) {
                        update(index, { kind: next as LinkKind });
                      }
                    }}
                    items={LINK_KIND_OPTIONS}
                  >
                    <SelectTrigger id={`${idBase}-kind`} className="w-full md:w-36">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LINK_KIND_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-end gap-1 md:pt-6">
                  <Button
                    type="button"
                    variant="outline"
                    className="size-10"
                    onClick={() => move(index, -1)}
                    disabled={index === 0}
                    aria-label={`Move link ${index + 1} up`}
                  >
                    <ArrowUp aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="size-10"
                    onClick={() => move(index, 1)}
                    disabled={index === links.length - 1}
                    aria-label={`Move link ${index + 1} down`}
                  >
                    <ArrowDown aria-hidden="true" />
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    className="size-10"
                    onClick={() => onChange(links.filter((_, i) => i !== index))}
                    aria-label={`Remove link ${index + 1}`}
                  >
                    <Trash2 aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div>
        <Button
          type="button"
          variant="outline"
          className="min-h-10"
          onClick={() => onChange([...links, createLinkRow()])}
        >
          <Plus aria-hidden="true" />
          Add link
        </Button>
      </div>
    </fieldset>
  );
}
