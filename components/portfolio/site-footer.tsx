import { ArrowUp } from "lucide-react";
import { ExternalLink } from "@/components/portfolio/external-link";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import type { ContactLink } from "@/lib/portfolio/contact";

type SiteFooterProps = {
  name: string;
  year: number;
  links: ContactLink[];
};

export function SiteFooter({ name, year, links }: SiteFooterProps) {
  return (
    <footer>
      <Separator />
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-6 py-10 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-semibold tracking-[-0.01em]">{name}</p>
          <p className="text-sm text-muted-foreground">
            © {year} {name}
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-1">
          {links.map((link) => (
            <ExternalLink key={`${link.kind}-${link.url}`} href={link.url} variant="ghost">
              {link.label}
            </ExternalLink>
          ))}
          <a href="#top" className={buttonVariants({ variant: "ghost" })}>
            Back to top
            <ArrowUp data-icon="inline-end" aria-hidden="true" className="text-muted-foreground" />
          </a>
        </nav>
      </div>
    </footer>
  );
}
