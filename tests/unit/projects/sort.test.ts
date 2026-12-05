import { describe, expect, it } from "vitest";
import { compareProjects, sortProjects } from "../../../lib/projects/sort";

const project = (name: string, featured: boolean, sortOrder: number, _creationTime: number) => ({
  name,
  featured,
  sortOrder,
  _creationTime,
});

const names = (projects: ReadonlyArray<{ name: string }>) => projects.map((p) => p.name);

describe("sortProjects", () => {
  it("returns an empty list unchanged", () => {
    expect(sortProjects([])).toEqual([]);
  });

  it("places featured projects first even when they sit later in the saved order", () => {
    const sorted = sortProjects([
      project("plain early", false, 0, 1),
      project("featured late", true, 9, 2),
      project("plain late", false, 5, 3),
      project("featured early", true, 1, 4),
    ]);
    expect(names(sorted)).toEqual(["featured early", "featured late", "plain early", "plain late"]);
  });

  it("follows the saved order within each group", () => {
    const sorted = sortProjects([
      project("c", false, 7, 1),
      project("a", false, 1, 2),
      project("b", false, 3, 3),
    ]);
    expect(names(sorted)).toEqual(["a", "b", "c"]);
  });

  it("breaks ties by creation time so the order does not change between loads", () => {
    const rows = [
      project("third", false, 2, 30),
      project("first", false, 2, 10),
      project("second", false, 2, 20),
    ];
    expect(names(sortProjects(rows))).toEqual(["first", "second", "third"]);
    expect(names(sortProjects([...rows].reverse()))).toEqual(["first", "second", "third"]);
  });

  it("does not mutate its input", () => {
    const rows = [project("b", false, 2, 1), project("a", true, 1, 2)];
    sortProjects(rows);
    expect(names(rows)).toEqual(["b", "a"]);
  });
});

describe("compareProjects", () => {
  it("is zero only for identical positions", () => {
    const a = project("a", false, 1, 5);
    expect(compareProjects(a, { ...a })).toBe(0);
    expect(compareProjects(a, project("b", false, 1, 6))).toBeLessThan(0);
  });
});
