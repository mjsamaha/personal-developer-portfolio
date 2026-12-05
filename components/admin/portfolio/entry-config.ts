import type { DefaultFunctionArgs, FunctionReference } from "convex/server";
import type { EntryStatus, FieldErrors } from "@/components/admin/portfolio/form-utils";

export type FieldConfig = {
  name: string;
  label: string;
  control: "text" | "markdown" | "date" | "url";
  optional?: boolean;
  hint?: string;
  placeholder?: string;
};

export type FormValues = Record<string, string>;

export type EntryDoc = {
  _id: string;
  status: EntryStatus;
  sortOrder: number;
  publishedAt?: number;
};

// D is the stored document, C the create arguments and U the update arguments.
export type EntryConfig<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
> = {
  singular: string;
  heading: string;
  basePath: string;
  fields: FieldConfig[];
  scopeNote?: string;
  validate: (values: FormValues) => FieldErrors;
  initialValues: (doc: D | null) => FormValues;
  toCreateArgs: (values: FormValues) => C;
  toUpdateArgs: (id: D["_id"], values: FormValues) => U;
  itemName: (doc: D) => string;
  itemDetail: (doc: D) => string | undefined;
  // Moves stay inside the same scope (e.g. a skill category); omitted means the whole list.
  scopeKey?: (doc: D) => string;
};

export type EntryApi<
  D extends EntryDoc,
  C extends DefaultFunctionArgs,
  U extends DefaultFunctionArgs,
> = {
  adminList: FunctionReference<"query", "public", { status?: EntryStatus }, D[]>;
  adminCreate: FunctionReference<"mutation", "public", C, unknown>;
  adminUpdate: FunctionReference<"mutation", "public", U, unknown>;
  adminSetStatus: FunctionReference<
    "mutation",
    "public",
    { id: D["_id"]; status: EntryStatus },
    unknown
  >;
  adminMove: FunctionReference<
    "mutation",
    "public",
    { id: D["_id"]; direction: "up" | "down" },
    unknown
  >;
  adminRemove: FunctionReference<
    "mutation",
    "public",
    { id: D["_id"]; confirmDelete?: boolean },
    unknown
  >;
};
