import { splitEmail } from "@/lib/portfolio/email";

export type ContactLink = {
  label: string;
  url: string;
  kind: "github" | "linkedin" | "website" | "other";
};

// Only secure links are ever rendered, even if something else was stored.
export function safeContactLinks(links: ContactLink[]): ContactLink[] {
  return links.filter((link) => link.url.startsWith("https://"));
}

export function hasContactDetails(email: string | undefined, links: ContactLink[]): boolean {
  return splitEmail(email) !== undefined || safeContactLinks(links).length > 0;
}
