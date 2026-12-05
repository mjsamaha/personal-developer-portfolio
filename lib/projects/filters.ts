export type ProjectFilters = { categorySlug: string | null; technologySlugs: string[] };

type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

// Reads `?category=` and the comma-separated `?tech=`. Values are only trimmed here; the backend
// decides which ones are real and drops the rest individually.
export function parseProjectFilters(params: SearchParams): ProjectFilters {
  const technologySlugs = first(params.tech)
    .split(",")
    .map((slug) => slug.trim())
    .filter((slug) => slug !== "");
  return {
    categorySlug: first(params.category) || null,
    technologySlugs: [...new Set(technologySlugs)],
  };
}

// Always a plain path so a selection change is an ordinary document navigation.
export function projectsHref({ categorySlug, technologySlugs }: ProjectFilters): string {
  const query = new URLSearchParams();
  if (categorySlug !== null) {
    query.set("category", categorySlug);
  }
  if (technologySlugs.length > 0) {
    query.set("tech", technologySlugs.join(","));
  }
  const search = query.toString().replaceAll("%2C", ",");
  return search === "" ? "/projects" : `/projects?${search}`;
}

export function hasActiveFilters({ categorySlug, technologySlugs }: ProjectFilters) {
  return categorySlug !== null || technologySlugs.length > 0;
}

// Filter changes are deliberate document navigations, so they use plain anchors rather than a
// client link that would prefetch or replay a cached response.
export const CLEAR_FILTERS_HREF = projectsHref({ categorySlug: null, technologySlugs: [] });
