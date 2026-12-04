import { EntryCard, EntryList } from "@/components/portfolio/entry";
import { ExternalLink } from "@/components/portfolio/external-link";
import { PortfolioSection } from "@/components/portfolio/portfolio-section";
import { Badge } from "@/components/ui/badge";
import { formatCalendarDate, isExpired } from "@/lib/portfolio/dates";

export type CertificationEntry = {
  _id: string;
  name: string;
  issuer: string;
  issuedDate?: string;
  expiresDate?: string;
  credentialUrl?: string;
};

type CertificationsSectionProps = {
  entries: CertificationEntry[];
  // ISO date (YYYY-MM-DD) computed by the page at request time.
  today: string;
};

export function CertificationsSection({ entries, today }: CertificationsSectionProps) {
  if (entries.length === 0) {
    return null;
  }

  return (
    <PortfolioSection id="certifications" title="Certifications">
      <EntryList>
        {entries.map((entry) => {
          const expired = isExpired(entry.expiresDate, today);
          const dates = [
            entry.issuedDate ? `Issued ${formatCalendarDate(entry.issuedDate)}` : null,
            entry.expiresDate ? `Expires ${formatCalendarDate(entry.expiresDate)}` : null,
          ].filter(Boolean);
          const verifyUrl = entry.credentialUrl?.startsWith("https://")
            ? entry.credentialUrl
            : undefined;

          return (
            <li key={entry._id}>
              <EntryCard
                title={entry.name}
                subtitle={entry.issuer}
                meta={
                  dates.length > 0 || expired ? (
                    <>
                      {dates.length > 0 ? <span>{dates.join(" · ")}</span> : null}
                      {expired ? <Badge variant="warning">Expired</Badge> : null}
                    </>
                  ) : null
                }
              >
                {verifyUrl ? (
                  <ExternalLink href={verifyUrl} className="w-fit">
                    Verify credential
                    <span className="sr-only"> for {entry.name}</span>
                  </ExternalLink>
                ) : null}
              </EntryCard>
            </li>
          );
        })}
      </EntryList>
    </PortfolioSection>
  );
}
