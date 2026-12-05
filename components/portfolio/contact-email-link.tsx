"use client";

import { useSyncExternalStore } from "react";
import { Mail } from "lucide-react";
import { LinkButton } from "@/components/link-button";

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
      <LinkButton icon={Mail} iconPosition="start">
        {user} [at] {domain.split(".").join(" [dot] ")}
      </LinkButton>
    );
  }

  const address = `${user}@${domain}`;
  return (
    <LinkButton href={`mailto:${address}`} icon={Mail} iconPosition="start">
      {address}
    </LinkButton>
  );
}
