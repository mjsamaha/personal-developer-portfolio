export type SkillGroup<T> = {
  key: string;
  label: string;
  skills: T[];
};

type GroupableSkill = { group: string; _creationTime: number };

function groupKey(group: string) {
  return group.trim().toLowerCase();
}

// Input is published skills already in admin order. Groups appear in the order of their first
// member; the label comes from the earliest-created member so reordering never changes it.
export function groupSkills<T extends GroupableSkill>(skills: T[]): SkillGroup<T>[] {
  const groups = new Map<string, { labelSource: T; skills: T[] }>();

  for (const skill of skills) {
    const key = groupKey(skill.group);
    const existing = groups.get(key);

    if (!existing) {
      groups.set(key, { labelSource: skill, skills: [skill] });
      continue;
    }

    existing.skills.push(skill);
    if (skill._creationTime < existing.labelSource._creationTime) {
      existing.labelSource = skill;
    }
  }

  return Array.from(groups, ([key, group]) => ({
    key,
    label: group.labelSource.group.trim() || "Other",
    skills: group.skills,
  }));
}
