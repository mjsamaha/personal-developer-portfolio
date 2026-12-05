export type SortableProject = {
  featured: boolean;
  sortOrder: number;
  _creationTime: number;
};

// Public list order: featured first, then the admin-defined position, then creation time so
// projects sharing a position keep a stable order between loads.
export function compareProjects(a: SortableProject, b: SortableProject): number {
  return (
    Number(b.featured) - Number(a.featured) ||
    a.sortOrder - b.sortOrder ||
    a._creationTime - b._creationTime
  );
}

export function sortProjects<T extends SortableProject>(projects: readonly T[]): T[] {
  return [...projects].sort(compareProjects);
}
