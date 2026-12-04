"use client";

import { useSyncExternalStore } from "react";
import { Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

type ContactEmailLinkProps = {
  user: string;
  domain: string;
};

const subscribe = () => () => {};

// Light obfuscation only: the server-rendered HTML never contains the full address, and the
// working mailto link is assembled in the browser after hydration.
export function ContactEmailLink({ user, domain }: ContactEmailLinkProps) {
  const hydrated = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  if (!hydrated) {
    return (
      <span className={buttonVariants({ variant: "outline" })}>
        <Mail aria-hidden="true" className="text-muted-foreground" />
        {user} [at] {domain.split(".").join(" [dot] ")}
      </span>
    );
  }

  const address = `${user}@${domain}`;
  return (
    <a href={`mailto:${address}`} className={buttonVariants({ variant: "outline" })}>
      <Mail aria-hidden="true" className="text-muted-foreground" />
      {address}
    </a>
  );
}
