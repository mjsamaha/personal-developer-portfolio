export const SLUG_MAX_LENGTH = 96;

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Proposes an address from free text: lowercase ASCII words joined by hyphens. Characters that
// cannot be transliterated are dropped, so the result can be empty and the caller must handle that.
// It never appends a collision suffix; a duplicate is rejected so shared addresses stay stable.
export function slugify(text: string, maxLength = SLUG_MAX_LENGTH): string {
  const words = text
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/['\u2019]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  return words.slice(0, maxLength).replace(/-+$/, "");
}

export function isValidSlug(slug: string, maxLength = SLUG_MAX_LENGTH): boolean {
  return slug.length >= 1 && slug.length <= maxLength && SLUG_PATTERN.test(slug);
}
