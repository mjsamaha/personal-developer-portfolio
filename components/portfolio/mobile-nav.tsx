"use client";

import { useRef, useState } from "react";
import { Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { SectionNavItem } from "@/lib/portfolio/nav";

export function MobileNav({ sections }: { sections: SectionNavItem[] }) {
  const [open, setOpen] = useState(false);
  const pendingId = useRef<string | null>(null);

  // The sheet locks page scroll while open, so jump to the section once it has finished closing.
  function onOpenChangeComplete(isOpen: boolean) {
    const id = pendingId.current;
    if (isOpen || id === null) {
      return;
    }
    pendingId.current = null;
    document.getElementById(id)?.scrollIntoView();
    history.replaceState(null, "", `#${id}`);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={onOpenChangeComplete}>
      <SheetTrigger
        render={<Button variant="outline" size="icon" className="md:hidden" />}
        aria-label="Open navigation menu"
      >
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right">
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Jump to a section of this page.</SheetDescription>
        </SheetHeader>
        <nav aria-label="Sections" className="flex flex-col gap-1 px-4">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={(event) => {
                event.preventDefault();
                pendingId.current = section.id;
                setOpen(false);
              }}
              className="flex min-h-10 items-center rounded-lg px-3 text-base hover:bg-muted"
            >
              {section.label}
            </a>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
