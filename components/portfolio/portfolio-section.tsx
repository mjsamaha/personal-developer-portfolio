import type { ReactNode } from "react";
import { Separator } from "@/components/ui/separator";

type PortfolioSectionProps = {
  id: string;
  title: string;
  children: ReactNode;
};

// Heading in a narrow left column on wide screens, content beside it; stacked on small screens.
export function PortfolioSection({ id, title, children }: PortfolioSectionProps) {
  const headingId = `${id}-heading`;

  return (
    <section id={id} aria-labelledby={headingId} className="scroll-mt-20">
      <Separator />
      <div className="mx-auto grid w-full max-w-5xl gap-6 px-6 py-14 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-12 md:py-20">
        <div className="flex flex-col gap-3 md:sticky md:top-24 md:self-start">
          <h2
            id={headingId}
            className="text-2xl leading-[1.3] font-semibold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]"
          >
            {title}
          </h2>
          <span
            data-section-accent
            aria-hidden="true"
            className="block h-0.5 w-10 origin-left rounded-full bg-highlight"
          />
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
