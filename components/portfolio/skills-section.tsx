import { EntryCard, EntryList } from "@/components/portfolio/entry";
import { PortfolioSection } from "@/components/portfolio/portfolio-section";
import { Badge } from "@/components/ui/badge";
import { groupSkills } from "@/lib/portfolio/group-skills";

export type SkillEntry = {
  _id: string;
  _creationTime: number;
  name: string;
  group: string;
};

export function SkillsSection({ skills }: { skills: SkillEntry[] }) {
  const groups = groupSkills(skills);
  if (groups.length === 0) {
    return null;
  }

  return (
    <PortfolioSection id="skills" title="Skills">
      <EntryList>
        {groups.map((group) => (
          <li key={group.key}>
            <EntryCard title={group.label}>
              <ul className="flex flex-wrap gap-2">
                {group.skills.map((skill) => (
                  <li key={skill._id}>
                    <Badge variant="secondary" size="lg">
                      {skill.name}
                    </Badge>
                  </li>
                ))}
              </ul>
            </EntryCard>
          </li>
        ))}
      </EntryList>
    </PortfolioSection>
  );
}
