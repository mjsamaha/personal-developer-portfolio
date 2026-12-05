import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { slugify } from "./slugs";
import { throwFieldError, validateSlug, validateTaxonomyName } from "./validators";

type TaxonomyTable = "projectCategories" | "projectTechnologies";

export type TaxonomyFields = { name: string; nameKey: string; slug: string };

// Callers trim the name; a missing slug is proposed from it. The name key makes the
// uniqueness check case-insensitive and indexable.
export function taxonomyFields(name: string, slug: string | undefined): TaxonomyFields {
  const trimmed = name.trim();
  return {
    name: trimmed,
    nameKey: trimmed.toLowerCase(),
    slug: slug === undefined ? slugify(trimmed) : slug.trim(),
  };
}

export function validateTaxonomy(fields: TaxonomyFields) {
  validateTaxonomyName(fields.name);
  validateSlug("slug", fields.slug);
}

// Both checks run inside the writing transaction, so two saves cannot claim the same value.
export async function assertTaxonomyUnique(
  ctx: MutationCtx,
  table: TaxonomyTable,
  fields: TaxonomyFields,
  ownId?: Id<TaxonomyTable>,
) {
  const sameName = await ctx.db
    .query(table)
    .withIndex("by_nameKey", (q) => q.eq("nameKey", fields.nameKey))
    .first();
  if (sameName !== null && sameName._id !== ownId) {
    throwFieldError("name", "is already used");
  }
  const sameSlug = await ctx.db
    .query(table)
    .withIndex("by_slug", (q) => q.eq("slug", fields.slug))
    .first();
  if (sameSlug !== null && sameSlug._id !== ownId) {
    throwFieldError("slug", "is already used");
  }
}
