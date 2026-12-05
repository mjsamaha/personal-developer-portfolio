"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "convex/react";
import type { DefaultFunctionArgs } from "convex/server";
import { Plus } from "lucide-react";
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
import type { EntryApi, EntryConfig, EntryDoc } from "@/components/admin/portfolio/entry-config";
import {
  fieldErrorFrom,
  STATUS_OPTIONS,
  type EntryStatus,
} from "@/components/admin/portfolio/form-utils";
import { ReorderButtons } from "@/components/admin/portfolio/reorder-buttons";
import { StatusSelect } from "@/components/admin/portfolio/status-select";

type StatusFilter = "all" | EntryStatus;

const FILTER_OPTIONS: ReadonlyArray<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "All statuses" },
  ...STATUS_OPTIONS,
];

type EntryListPageProps<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
> = {
  config: EntryConfig<D, C, U>;
  api: EntryApi<D, C, U>;
};

export function EntryListPage<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
>({ config, api }: EntryListPageProps<D, C, U>) {
  const [filter, setFilter] = useState<StatusFilter>("all");
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const entries = useQuery(api.adminList, filter === "all" ? {} : { status: filter });
  const move = useMutation(api.adminMove);
  const setStatus = useMutation(api.adminSetStatus);

  const filtered = filter !== "all";
  const scopeOf = (doc: D) => config.scopeKey?.(doc) ?? "";

  async function onStatusChange(doc: D, status: EntryStatus) {
    setActionError(null);
    setBusy(true);
    try {
      await setStatus({ id: doc._id, status });
    } catch {
      setActionError(
        `Could not change the status of ${config.itemName(doc)}. Your session may have expired or you may not have access.`,
      );
    } finally {
      setBusy(false);
    }
  }

  async function onMove(doc: D, direction: "up" | "down") {
    setActionError(null);
    setBusy(true);
    try {
      await move({ id: doc._id, direction });
    } catch (error) {
      const fieldError = fieldErrorFrom(error);
      setActionError(
        fieldError !== null
          ? `Could not move ${config.itemName(doc)}: it ${fieldError.message}.`
          : "The change could not be saved. Your session may have expired or you may not have access.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[2rem] leading-[1.2] font-semibold tracking-[-0.01em]">
          {config.heading}
        </h1>
        <Link href={`${config.basePath}/new`} className={buttonVariants()}>
          <Plus aria-hidden="true" />
          New {config.singular}
        </Link>
      </div>

      <div className="flex flex-col gap-1">
        <Label htmlFor="status-filter">Filter by status</Label>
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
          <SelectTrigger id="status-filter" className="w-full max-w-xs">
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
        Visitors see only published entries, in this order.{" "}
        {filtered
          ? "Show all statuses to reorder."
          : (config.scopeNote ?? "Use the arrows to change the order.")}
      </p>

      {actionError ? (
        <p role="alert" className="text-sm text-destructive">
          {actionError}
        </p>
      ) : null}

      {entries === undefined ? (
        <Skeleton className="h-16 w-full max-w-3xl" />
      ) : entries.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {filtered ? "No entries have this status." : `No ${config.heading.toLowerCase()} yet.`}
        </p>
      ) : (
        <ul className="flex max-w-3xl flex-col gap-2">
          {entries.map((doc, index) => {
            const scope = scopeOf(doc);
            const canMoveUp = entries.slice(0, index).some((other) => scopeOf(other) === scope);
            const canMoveDown = entries.slice(index + 1).some((other) => scopeOf(other) === scope);
            const name = config.itemName(doc);
            const detail = config.itemDetail(doc);

            return (
              <li
                key={doc._id}
                className="flex flex-wrap items-center gap-3 rounded-lg border border-border p-3"
              >
                <ReorderButtons
                  label={name}
                  canMoveUp={canMoveUp}
                  canMoveDown={canMoveDown}
                  onMove={(direction) => void onMove(doc, direction)}
                  disabled={filtered || busy}
                />
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-medium">{name}</span>
                  {detail ? (
                    <span className="truncate text-sm text-muted-foreground">{detail}</span>
                  ) : null}
                </div>
                <StatusSelect
                  status={doc.status}
                  label={name}
                  onChange={(status) => void onStatusChange(doc, status)}
                  disabled={busy}
                />
                <Link
                  href={`${config.basePath}/${doc._id}`}
                  className={buttonVariants({ variant: "outline" })}
                  aria-label={`Edit ${name}`}
                >
                  Edit
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
