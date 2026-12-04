import { MobileNav } from "@/components/portfolio/mobile-nav";
import { buttonVariants } from "@/components/ui/button";
import type { SectionNavItem } from "@/lib/portfolio/nav";

type SiteHeaderProps = {
  name: string;
  sections: SectionNavItem[];
};

export function SiteHeader({ name, sections }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between gap-4 px-6">
        <a
          href="#top"
          className="rounded-md text-base font-semibold tracking-[-0.01em] hover:text-primary"
        >
          {name}
        </a>

        {sections.length > 0 ? (
          <>
            <nav aria-label="Sections" className="hidden items-center gap-1 md:flex">
              {sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className={buttonVariants({ variant: "ghost" })}
                >
                  {section.label}
                </a>
              ))}
            </nav>
            <MobileNav sections={sections} />
          </>
        ) : null}
      </div>
    </header>
  );
}
