import { MapPin } from "lucide-react";
import { ExternalLink } from "@/components/portfolio/external-link";
import { MarkdownContent } from "@/components/portfolio/markdown-content";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import type { ContactLink } from "@/lib/portfolio/contact";

type ProfileIntroProps = {
  profile: {
    displayName: string;
    headline: string;
    bio: string;
    location?: string;
  } | null;
  // Anchor for the primary action; omitted when there are no contact details to link to.
  contactHref?: string;
  // Secure external links promoted next to the primary action.
  links?: ContactLink[];
};

export function ProfileIntro({ profile, contactHref, links = [] }: ProfileIntroProps) {
  if (profile === null) {
    return null;
  }

  return (
    <section
      aria-labelledby="profile-heading"
      className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-6 py-16 md:py-24"
    >
      <div className="flex flex-col items-start gap-5">
        {profile.location ? (
          <Badge variant="outline" size="lg">
            <MapPin data-icon="inline-start" aria-hidden="true" />
            {profile.location}
          </Badge>
        ) : null}
        <h1
          id="profile-heading"
          className="text-[2.5rem] leading-[1.1] font-semibold tracking-[-0.01em] md:text-5xl"
        >
          {profile.displayName}
        </h1>
        <p className="max-w-[44ch] text-xl leading-[1.4] text-muted-foreground">
          {profile.headline}
        </p>
      </div>

      <MarkdownContent content={profile.bio} variant="reading" />

      {contactHref || links.length > 0 ? (
        <div className="flex flex-wrap items-center gap-3">
          {contactHref ? (
            <a href={contactHref} className={buttonVariants({ size: "lg" })}>
              Get in touch
            </a>
          ) : null}
          {links.map((link) => (
            <ExternalLink key={`${link.kind}-${link.url}`} href={link.url} size="lg">
              {link.label}
            </ExternalLink>
          ))}
        </div>
      ) : null}
    </section>
  );
}
