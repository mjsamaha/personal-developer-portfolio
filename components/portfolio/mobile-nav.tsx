"use client";

import { useRef, useState } from "react";
import Link from "next/link";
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
import { PROJECTS_LINK, type SectionNavItem } from "@/lib/portfolio/nav";

type MobileNavProps = {
  sections: SectionNavItem[];
  currentId: SectionNavItem["id"] | null;
};

export function MobileNav({ sections, currentId }: MobileNavProps) {
  const [open, setOpen] = useState(false);
  const pendingId = useRef<SectionNavItem["id"] | null>(null);

  // The sheet locks page scroll while open, so jump to the section once it has finished closing.
  function onOpenChangeComplete(isOpen: boolean) {
    const id = pendingId.current;
    if (isOpen || id === null) {
      return;
    }
    pendingId.current = null;
    window.location.hash = id;
  }

  return (
    <Sheet open={open} onOpenChange={setOpen} onOpenChangeComplete={onOpenChangeComplete}>
      <SheetTrigger
        render={<Button variant="outline" size="icon" className="shrink-0 md:hidden" />}
        aria-label="Open navigation menu"
      >
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" data-lenis-prevent>
        <SheetHeader>
          <SheetTitle>Navigation</SheetTitle>
          <SheetDescription>Jump to a section of this page or view projects.</SheetDescription>
        </SheetHeader>
        <nav aria-label="Primary" className="flex flex-col gap-1 px-4">
          {sections.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={(event) => {
                event.preventDefault();
                pendingId.current = section.id;
                setOpen(false);
              }}
              aria-current={currentId === section.id ? "location" : undefined}
              className="flex min-h-10 items-center rounded-lg px-3 text-base hover:bg-muted"
            >
              {section.label}
              {currentId === section.id ? (
                <span aria-hidden="true" className="ml-2 text-sm leading-none">
                  •
                </span>
              ) : null}
            </a>
          ))}
          <Link
            href={PROJECTS_LINK.href}
            prefetch={false}
            className="flex min-h-10 items-center rounded-lg px-3 text-base hover:bg-muted"
          >
            {PROJECTS_LINK.label}
          </Link>
        </nav>
      </SheetContent>
    </Sheet>
  );
}
