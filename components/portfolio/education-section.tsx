import { EntryCard, EntryList } from "@/components/portfolio/entry";
import { MarkdownContent } from "@/components/portfolio/markdown-content";
import { PortfolioSection } from "@/components/portfolio/portfolio-section";
import { formatDateRange } from "@/lib/portfolio/dates";

export type EducationEntry = {
  _id: string;
  institution: string;
  credential: string;
  field?: string;
  startDate?: string;
  endDate?: string;
  summary?: string;
};

export function EducationSection({ entries }: { entries: EducationEntry[] }) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <PortfolioSection id="education" title="Education">
      <EntryList>
        {entries.map((entry) => (
          <li key={entry._id}>
            <EntryCard
              title={entry.credential}
              subtitle={[entry.institution, entry.field].filter(Boolean).join(" · ")}
              meta={formatDateRange(entry.startDate, entry.endDate)}
            >
              {entry.summary ? <MarkdownContent content={entry.summary} demoteHeadings /> : null}
            </EntryCard>
          </li>
        ))}
      </EntryList>
    </PortfolioSection>
  );
}
