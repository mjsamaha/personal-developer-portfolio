import type { ReactNode } from "react";
import { ArrowUpRight } from "lucide-react";
import { LinkButton } from "@/components/link-button";

type ExternalLinkProps = {
  href: string;
  children: ReactNode;
  size?: "default" | "sm" | "lg";
  className?: string;
};

// A LinkButton opened safely in a new tab (no opener, no referrer).
export function ExternalLink({ href, children, size = "default", className }: ExternalLinkProps) {
  return (
    <LinkButton
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      referrerPolicy="no-referrer"
      size={size}
      className={className}
      icon={ArrowUpRight}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </LinkButton>
  );
}
