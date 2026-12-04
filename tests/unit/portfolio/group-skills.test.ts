import { describe, expect, it } from "vitest";
import { groupSkills } from "../../../lib/portfolio/group-skills";

type Skill = { name: string; group: string; _creationTime: number };

const skill = (name: string, group: string, _creationTime: number): Skill => ({
  name,
  group,
  _creationTime,
});

describe("groupSkills", () => {
  it("returns no groups when there are no published skills", () => {
    expect(groupSkills([])).toEqual([]);
  });

  it("groups case- and whitespace-insensitively", () => {
    const groups = groupSkills([
      skill("TypeScript", "Languages", 1),
      skill("Go", " languages ", 2),
      skill("React", "Frameworks", 3),
    ]);

    expect(groups.map((group) => group.skills.map((s) => s.name))).toEqual([
      ["TypeScript", "Go"],
      ["React"],
    ]);
  });

  it("displays the casing of the first-entered skill in the group", () => {
    const groups = groupSkills([skill("Go", "languages ", 5), skill("TypeScript", "Languages", 9)]);
    expect(groups).toHaveLength(1);
    expect(groups[0].label).toBe("languages");
  });

  it("keeps the first-entered casing when the admin reorders skills", () => {
    const entered = [skill("TypeScript", "Languages", 1), skill("Go", "LANGUAGES", 2)];
    const reordered = [...entered].reverse();

    expect(groupSkills(entered)[0].label).toBe("Languages");
    expect(groupSkills(reordered)[0].label).toBe("Languages");
  });

  it("orders groups by the position of their first member in admin order", () => {
    const groups = groupSkills([
      skill("React", "Frameworks", 3),
      skill("TypeScript", "Languages", 1),
      skill("Next.js", "frameworks", 4),
    ]);

    expect(groups.map((group) => group.label)).toEqual(["Frameworks", "Languages"]);
    expect(groups[0].skills.map((s) => s.name)).toEqual(["React", "Next.js"]);
  });

  it("uses array order to break creation-time ties", () => {
    const groups = groupSkills([skill("A", "First", 1), skill("B", "first", 1)]);
    expect(groups[0].label).toBe("First");
  });

  it("only produces groups that contain at least one input skill", () => {
    const groups = groupSkills([skill("Go", "Languages", 1)]);
    expect(groups.map((group) => group.label)).toEqual(["Languages"]);
  });
});
