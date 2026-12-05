import { Check } from "lucide-react";
import { LinkButton } from "@/components/link-button";
import {
  CLEAR_FILTERS_HREF,
  hasActiveFilters,
  projectsHref,
  type ProjectFilters as ActiveFilters,
} from "@/lib/projects/filters";

type Option = { slug: string; name: string };

type ProjectFiltersProps = {
  options: { categories: Option[]; technologies: Option[] };
  activeFilters: ActiveFilters;
};

function FilterLink({ href, selected, label }: { href: string; selected: boolean; label: string }) {
  // A plain anchor on purpose: every change is a document navigation, so no prefetched or cached
  // response can replay a stale list, and it works without any script.
  return (
    <LinkButton
      href={href}
      size="sm"
      aria-current={selected ? "true" : undefined}
      selected={selected}
      // Selection is also shown by the check mark and hidden text, not only the tint.
      icon={selected ? Check : undefined}
      iconPosition="start"
    >
      {label}
      {selected ? <span className="sr-only"> (selected)</span> : null}
    </LinkButton>
  );
}

// Only the options the backend returns are offered, and each link toggles one value while the
// rest of the selection stays, so the address always describes what is shown.
export function ProjectFilters({ options, activeFilters }: ProjectFiltersProps) {
  if (options.categories.length === 0 && options.technologies.length === 0) {
    return null;
  }

  return (
    <nav aria-label="Filter projects" className="flex flex-col gap-4">
      {options.categories.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">Category</h2>
          <ul className="flex flex-wrap gap-2">
            {options.categories.map((category) => {
              const selected = activeFilters.categorySlug === category.slug;
              return (
                <li key={category.slug}>
                  <FilterLink
                    label={category.name}
                    selected={selected}
                    href={projectsHref({
                      ...activeFilters,
                      categorySlug: selected ? null : category.slug,
                    })}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {options.technologies.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h2 className="text-sm font-medium text-muted-foreground">
            Technology <span className="font-normal">(projects using any selected)</span>
          </h2>
          <ul className="flex flex-wrap gap-2">
            {options.technologies.map((technology) => {
              const selected = activeFilters.technologySlugs.includes(technology.slug);
              return (
                <li key={technology.slug}>
                  <FilterLink
                    label={technology.name}
                    selected={selected}
                    href={projectsHref({
                      ...activeFilters,
                      technologySlugs: selected
                        ? activeFilters.technologySlugs.filter((slug) => slug !== technology.slug)
                        : [...activeFilters.technologySlugs, technology.slug],
                    })}
                  />
                </li>
              );
            })}
          </ul>
        </div>
      ) : null}
      {hasActiveFilters(activeFilters) ? (
        <p>
          <LinkButton href={CLEAR_FILTERS_HREF} size="sm">
            Clear all filters
          </LinkButton>
        </p>
      ) : null}
    </nav>
  );
}
