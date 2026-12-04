import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

type ExternalLinkProps = {
  href: string;
  children: ReactNode;
  variant?: "default" | "outline" | "secondary" | "ghost";
  size?: "default" | "sm" | "lg";
  className?: string;
};

// A real <a> styled as a shadcn button, opened safely in a new tab (no opener, no referrer).
export function ExternalLink({
  href,
  children,
  variant = "outline",
  size = "default",
  className,
}: ExternalLinkProps) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      className={buttonVariants({ variant, size, className })}
    >
      {children}
      <ArrowUpRight data-icon="inline-end" aria-hidden="true" className="text-muted-foreground" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
