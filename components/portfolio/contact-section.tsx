import { ContactEmailLink } from "@/components/portfolio/contact-email-link";
import { ExternalLink } from "@/components/portfolio/external-link";
import { PortfolioSection } from "@/components/portfolio/portfolio-section";
import { hasContactDetails, safeContactLinks, type ContactLink } from "@/lib/portfolio/contact";
import { splitEmail } from "@/lib/portfolio/email";

const KIND_LABELS: Record<ContactLink["kind"], string> = {
  github: "GitHub",
  linkedin: "LinkedIn",
  website: "Website",
  other: "Link",
};

type ContactSectionProps = {
  email?: string;
  links: ContactLink[];
};

export function ContactSection({ email, links }: ContactSectionProps) {
  if (!hasContactDetails(email, links)) {
    return null;
  }

  const emailParts = splitEmail(email);

  return (
    <PortfolioSection id="contact" title="Contact">
      <div className="flex flex-col gap-6">
        <p className="max-w-prose text-[1.0625rem] leading-[1.65] text-muted-foreground">
          Get in touch, or find me elsewhere online.
        </p>
        <ul className="flex flex-wrap gap-3">
          {emailParts ? (
            <li>
              <ContactEmailLink user={emailParts.user} domain={emailParts.domain} />
            </li>
          ) : null}
          {safeContactLinks(links).map((link) => {
            const kind = KIND_LABELS[link.kind];
            // The kind is only shown when the label doesn't already say it.
            const showKind = link.label.trim().toLowerCase() !== kind.toLowerCase();

            return (
              <li key={`${link.kind}-${link.url}`}>
                <ExternalLink href={link.url}>
                  {link.label}
                  {showKind ? <span className="text-muted-foreground">{kind}</span> : null}
                </ExternalLink>
              </li>
            );
          })}
        </ul>
      </div>
    </PortfolioSection>
  );
}
