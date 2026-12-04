import { EntryCard, EntryList } from "@/components/portfolio/entry";
import { MarkdownContent } from "@/components/portfolio/markdown-content";
import { PortfolioSection } from "@/components/portfolio/portfolio-section";
import { formatDateRange } from "@/lib/portfolio/dates";

export type ExperienceEntry = {
  _id: string;
  company: string;
  title: string;
  location?: string;
  startDate: string;
  endDate?: string;
  summary: string;
};

export function ExperienceSection({ entries }: { entries: ExperienceEntry[] }) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <PortfolioSection id="experience" title="Experience">
      <EntryList>
        {entries.map((entry) => (
          <li key={entry._id}>
            <EntryCard
              title={entry.title}
              subtitle={[entry.company, entry.location].filter(Boolean).join(" · ")}
              meta={formatDateRange(entry.startDate, entry.endDate, { presentWhenOpen: true })}
            >
              <MarkdownContent content={entry.summary} demoteHeadings />
            </EntryCard>
          </li>
        ))}
      </EntryList>
    </PortfolioSection>
  );
}
